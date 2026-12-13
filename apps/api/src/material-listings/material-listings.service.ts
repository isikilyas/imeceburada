import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { unlink } from "fs/promises";
import { join } from "path";
import { PrismaService } from "../prisma/prisma.service";
import { TaxonomyService } from "../taxonomy/taxonomy.service";
import { RequestUser } from "../auth/types/request-user";
import { FUZZY_SEARCH_POOL_SIZE, rankByFuzzyMatch } from "../common/fuzzy-search.util";
import { CreateMaterialListingDto } from "./dto/create-material-listing.dto";
import { UpdateMaterialListingDto } from "./dto/update-material-listing.dto";
import { SearchMaterialListingsDto } from "./dto/search-material-listings.dto";
import { getMaterialUnit, MATERIAL_TYPES } from "@imeceburada/shared";

const supplierInclude = { supplier: true };

/** materialType DB'de "BETON_C30" gibi bir kod olarak tutulur — yakın arama için okunabilir etikete çevrilir. */
const materialTypeLabelByValue = new Map(MATERIAL_TYPES.map((t) => [t.value, t.label]));

export const MAX_MATERIAL_LISTING_PHOTOS = 5;

interface ListingWithSupplier {
  id: string;
  supplierId: string;
  materialType: string;
  unit: string;
  city: string;
  district: string | null;
  price: number;
  photoUrls: string[];
  description: string;
  status: string;
  createdAt: Date;
  supplier: {
    companyName: string;
    phone: string | null;
    phoneVisible: boolean;
    phoneVerifiedAt: Date | null;
    companyEmail: string | null;
  };
}

@Injectable()
export class MaterialListingsService {
  constructor(
    private prisma: PrismaService,
    private taxonomyService: TaxonomyService,
  ) {}

  private async getSupplierId(user: RequestUser): Promise<string> {
    const supplier = await this.prisma.supplierProfile.findUnique({ where: { userId: user.id } });
    if (!supplier) throw new NotFoundException("Tedarikçi profili bulunamadı");
    return supplier.id;
  }

  async search(query: SearchMaterialListingsDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const baseWhere = {
      status: "AVAILABLE" as const,
      supplier: { user: { deactivatedAt: null } },
      photoUrls: { isEmpty: false },
      ...(query.materialType ? { materialType: query.materialType } : {}),
      ...(query.city ? { city: query.city } : {}),
      ...(query.district ? { district: query.district } : {}),
    };
    const where = {
      ...baseWhere,
      ...(query.q ? { description: { contains: query.q, mode: "insensitive" as const } } : {}),
    };

    let [items, total] = await Promise.all([
      this.prisma.materialListing.findMany({
        where,
        include: supplierInclude,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.materialListing.count({ where }),
    ]);
    let resultPage = page;

    if (items.length === 0 && query.q) {
      const pool = await this.prisma.materialListing.findMany({
        where: baseWhere,
        include: supplierInclude,
        orderBy: { createdAt: "desc" },
        take: FUZZY_SEARCH_POOL_SIZE,
      });
      items = rankByFuzzyMatch(
        query.q,
        pool,
        (listing) => `${materialTypeLabelByValue.get(listing.materialType) ?? listing.materialType} ${listing.description}`,
        pageSize,
      );
      total = items.length;
      resultPage = 1;
    }

    return { items: items.map(this.toSummaryDto), total, page: resultPage, pageSize };
  }

  /** Detay — misafir kullanıcı iletişim bilgisi göremesin diye giriş zorunlu (controller'da JwtAuthGuard). */
  async findOne(id: string) {
    const listing = await this.prisma.materialListing.findUnique({
      where: { id },
      include: { supplier: { include: { user: true } } },
    });
    if (!listing || listing.supplier.user.deactivatedAt) throw new NotFoundException("İlan bulunamadı");
    return this.toDto(listing);
  }

  async findMine(user: RequestUser) {
    const supplierId = await this.getSupplierId(user);
    const listings = await this.prisma.materialListing.findMany({
      where: { supplierId },
      include: supplierInclude,
      orderBy: { createdAt: "desc" },
    });
    return listings.map(this.toDto);
  }

  async create(user: RequestUser, dto: CreateMaterialListingDto) {
    const supplierId = await this.getSupplierId(user);
    const materialType = await this.taxonomyService.resolveOrQueueTerm("MATERIAL_TYPE", dto.materialType, user.id);
    const listing = await this.prisma.materialListing.create({
      data: { ...dto, materialType, unit: getMaterialUnit(materialType), supplierId },
      include: supplierInclude,
    });
    return this.toDto(listing);
  }

  async update(user: RequestUser, id: string, dto: UpdateMaterialListingDto) {
    const supplierId = await this.getSupplierId(user);
    const listing = await this.prisma.materialListing.findUnique({ where: { id } });
    if (!listing) throw new NotFoundException("İlan bulunamadı");
    if (listing.supplierId !== supplierId) throw new ForbiddenException("Bu ilanı düzenleme yetkiniz yok");

    const materialType = dto.materialType
      ? await this.taxonomyService.resolveOrQueueTerm("MATERIAL_TYPE", dto.materialType, user.id)
      : undefined;
    const updated = await this.prisma.materialListing.update({
      where: { id },
      data: {
        ...dto,
        ...(materialType ? { materialType, unit: getMaterialUnit(materialType) } : {}),
      },
      include: supplierInclude,
    });
    return this.toDto(updated);
  }

  async remove(user: RequestUser, id: string) {
    const supplierId = await this.getSupplierId(user);
    const listing = await this.prisma.materialListing.findUnique({ where: { id } });
    if (!listing) throw new NotFoundException("İlan bulunamadı");
    if (listing.supplierId !== supplierId) throw new ForbiddenException("Bu ilanı silme yetkiniz yok");

    await this.prisma.materialListing.update({ where: { id }, data: { status: "INACTIVE" } });
    return { success: true };
  }

  async addPhotos(user: RequestUser, id: string, filenames: string[]) {
    const supplierId = await this.getSupplierId(user);
    const listing = await this.prisma.materialListing.findUnique({ where: { id } });
    if (!listing) throw new NotFoundException("İlan bulunamadı");
    if (listing.supplierId !== supplierId) throw new ForbiddenException("Bu ilanı düzenleme yetkiniz yok");
    if (listing.photoUrls.length + filenames.length > MAX_MATERIAL_LISTING_PHOTOS) {
      throw new BadRequestException(`Bir ilana en fazla ${MAX_MATERIAL_LISTING_PHOTOS} görsel eklenebilir`);
    }

    const newUrls = filenames.map((filename) => `/uploads/materials/${filename}`);
    const updated = await this.prisma.materialListing.update({
      where: { id },
      data: { photoUrls: [...listing.photoUrls, ...newUrls] },
      include: supplierInclude,
    });
    return this.toDto(updated);
  }

  async removePhoto(user: RequestUser, id: string, url: string) {
    const supplierId = await this.getSupplierId(user);
    const listing = await this.prisma.materialListing.findUnique({ where: { id } });
    if (!listing) throw new NotFoundException("İlan bulunamadı");
    if (listing.supplierId !== supplierId) throw new ForbiddenException("Bu ilanı düzenleme yetkiniz yok");

    if (listing.photoUrls.includes(url)) {
      await unlink(join(process.cwd(), url)).catch(() => undefined);
    }
    const updated = await this.prisma.materialListing.update({
      where: { id },
      data: { photoUrls: listing.photoUrls.filter((u) => u !== url) },
      include: supplierInclude,
    });
    return this.toDto(updated);
  }

  /** Liste (arama) sonuçlarında gösterilen özet — misafire de açık olduğundan iletişim bilgisi İÇERMEZ. */
  private toSummaryDto = (listing: ListingWithSupplier) => ({
    id: listing.id,
    supplierId: listing.supplierId,
    supplierName: listing.supplier.companyName,
    supplierVerified: !!listing.supplier.phoneVerifiedAt,
    materialType: listing.materialType,
    unit: listing.unit,
    city: listing.city,
    district: listing.district,
    price: listing.price,
    photoUrls: listing.photoUrls,
    description: listing.description,
    status: listing.status,
    createdAt: listing.createdAt.toISOString(),
  });

  /** Detay — sadece giriş yapmış kullanıcıya gösterilir, iletişim bilgisini içerir. Tedarikçi telefonunu
   * gizlerse (phoneVisible=false) e-postası da aynı tercihle birlikte gizlenir — tutarlı tek "iletişim gizle" anahtarı. */
  private toDto = (listing: ListingWithSupplier) => ({
    ...this.toSummaryDto(listing),
    supplierPhone: listing.supplier.phoneVisible ? listing.supplier.phone : null,
    supplierEmail: listing.supplier.phoneVisible ? listing.supplier.companyEmail : null,
  });
}