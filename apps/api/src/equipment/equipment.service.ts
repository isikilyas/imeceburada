import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { unlink } from "fs/promises";
import { join } from "path";
import { EQUIPMENT_TYPES } from "@imeceburada/shared";
import { PrismaService } from "../prisma/prisma.service";
import { TaxonomyService } from "../taxonomy/taxonomy.service";
import { RequestUser } from "../auth/types/request-user";
import { FUZZY_SEARCH_POOL_SIZE, rankByFuzzyMatch } from "../common/fuzzy-search.util";
import { CreateEquipmentDto } from "./dto/create-equipment.dto";
import { UpdateEquipmentDto } from "./dto/update-equipment.dto";
import { SearchEquipmentDto } from "./dto/search-equipment.dto";

const ownerInclude = {
  owner: {
    include: { candidateProfile: true, companyProfile: true, subcontractorProfile: true, supplierProfile: true },
  },
};

/** equipmentType DB'de "MINI_EKSKAVATOR" gibi bir kod olarak tutulur — yakın arama için okunabilir etikete çevrilir. */
const equipmentTypeLabelByValue = new Map(EQUIPMENT_TYPES.map((t) => [t.value, t.label]));

interface OwnerProfileLike {
  companyName?: string;
  fullName?: string;
  phone: string | null;
  phoneVisible: boolean;
  phoneVerifiedAt: Date | null;
}

interface EquipmentWithOwner {
  id: string;
  ownerId: string;
  equipmentType: string;
  capacity: string | null;
  city: string;
  district: string | null;
  listingType: string;
  dailyRate: number | null;
  hourlyRate: number | null;
  salePrice: number | null;
  photoUrl: string | null;
  description: string;
  status: string;
  createdAt: Date;
  owner: {
    deactivatedAt: Date | null;
    candidateProfile: OwnerProfileLike | null;
    companyProfile: OwnerProfileLike | null;
    subcontractorProfile: OwnerProfileLike | null;
    supplierProfile: OwnerProfileLike | null;
  };
}

@Injectable()
export class EquipmentService {
  constructor(
    private prisma: PrismaService,
    private taxonomyService: TaxonomyService,
  ) {}

  async search(query: SearchEquipmentDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const baseWhere = {
      status: "AVAILABLE" as const,
      owner: { deactivatedAt: null },
      ...(query.equipmentType ? { equipmentType: query.equipmentType } : {}),
      ...(query.city ? { city: query.city } : {}),
      ...(query.district ? { district: query.district } : {}),
      ...(query.listingType ? { listingType: query.listingType } : {}),
    };
    const where = {
      ...baseWhere,
      ...(query.q ? { description: { contains: query.q, mode: "insensitive" as const } } : {}),
    };

    let [items, total] = await Promise.all([
      this.prisma.equipmentListing.findMany({
        where,
        include: ownerInclude,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.equipmentListing.count({ where }),
    ]);
    let resultPage = page;

    if (items.length === 0 && query.q) {
      const pool = await this.prisma.equipmentListing.findMany({
        where: baseWhere,
        include: ownerInclude,
        orderBy: { createdAt: "desc" },
        take: FUZZY_SEARCH_POOL_SIZE,
      });
      items = rankByFuzzyMatch(
        query.q,
        pool,
        (listing) => `${equipmentTypeLabelByValue.get(listing.equipmentType) ?? listing.equipmentType} ${listing.description}`,
        pageSize,
      );
      total = items.length;
      resultPage = 1;
    }

    return { items: items.map(this.toSummaryDto), total, page: resultPage, pageSize };
  }

  /** Detay — misafir kullanıcı iletişim bilgisi göremesin diye giriş zorunlu (controller'da JwtAuthGuard). */
  async findOne(id: string) {
    const listing = await this.prisma.equipmentListing.findUnique({ where: { id }, include: ownerInclude });
    if (!listing || listing.owner.deactivatedAt) throw new NotFoundException("İlan bulunamadı");
    return this.toDto(listing);
  }

  async findMine(user: RequestUser) {
    const listings = await this.prisma.equipmentListing.findMany({
      where: { ownerId: user.id },
      include: ownerInclude,
      orderBy: { createdAt: "desc" },
    });
    return listings.map(this.toDto);
  }

  async create(user: RequestUser, dto: CreateEquipmentDto) {
    const equipmentType = await this.taxonomyService.resolveOrQueueTerm(
      "EQUIPMENT_TYPE",
      dto.equipmentType,
      user.id,
    );
    const listing = await this.prisma.equipmentListing.create({
      data: { ...dto, equipmentType, ownerId: user.id },
      include: ownerInclude,
    });
    return this.toDto(listing);
  }

  async update(user: RequestUser, id: string, dto: UpdateEquipmentDto) {
    const listing = await this.prisma.equipmentListing.findUnique({ where: { id } });
    if (!listing) throw new NotFoundException("İlan bulunamadı");
    if (listing.ownerId !== user.id) throw new ForbiddenException("Bu ilanı düzenleme yetkiniz yok");

    const equipmentType = dto.equipmentType
      ? await this.taxonomyService.resolveOrQueueTerm("EQUIPMENT_TYPE", dto.equipmentType, user.id)
      : undefined;
    const updated = await this.prisma.equipmentListing.update({
      where: { id },
      data: { ...dto, ...(equipmentType ? { equipmentType } : {}) },
      include: ownerInclude,
    });
    return this.toDto(updated);
  }

  async remove(user: RequestUser, id: string) {
    const listing = await this.prisma.equipmentListing.findUnique({ where: { id } });
    if (!listing) throw new NotFoundException("İlan bulunamadı");
    if (listing.ownerId !== user.id) throw new ForbiddenException("Bu ilanı silme yetkiniz yok");

    await this.prisma.equipmentListing.update({ where: { id }, data: { status: "INACTIVE" } });
    return { success: true };
  }

  async setPhoto(user: RequestUser, id: string, filename: string) {
    const listing = await this.prisma.equipmentListing.findUnique({ where: { id } });
    if (!listing) throw new NotFoundException("İlan bulunamadı");
    if (listing.ownerId !== user.id) throw new ForbiddenException("Bu ilanı düzenleme yetkiniz yok");

    if (listing.photoUrl) await unlink(join(process.cwd(), listing.photoUrl)).catch(() => undefined);
    const photoUrl = `/uploads/equipment/${filename}`;
    const updated = await this.prisma.equipmentListing.update({
      where: { id },
      data: { photoUrl },
      include: ownerInclude,
    });
    return this.toDto(updated);
  }

  async removePhoto(user: RequestUser, id: string) {
    const listing = await this.prisma.equipmentListing.findUnique({ where: { id } });
    if (!listing) throw new NotFoundException("İlan bulunamadı");
    if (listing.ownerId !== user.id) throw new ForbiddenException("Bu ilanı düzenleme yetkiniz yok");

    if (listing.photoUrl) await unlink(join(process.cwd(), listing.photoUrl)).catch(() => undefined);
    const updated = await this.prisma.equipmentListing.update({
      where: { id },
      data: { photoUrl: null },
      include: ownerInclude,
    });
    return this.toDto(updated);
  }

  /** Dört hesap türünden (COMPANY/SUBCONTRACTOR/SUPPLIER/CANDIDATE) hangisi sahipse onun profilini döner. */
  private ownerProfile(owner: EquipmentWithOwner["owner"]): OwnerProfileLike | null {
    return owner.companyProfile ?? owner.subcontractorProfile ?? owner.supplierProfile ?? owner.candidateProfile ?? null;
  }

  private ownerName(owner: EquipmentWithOwner["owner"]): string {
    const profile = this.ownerProfile(owner);
    return profile?.companyName ?? profile?.fullName ?? "Kullanıcı";
  }

  /** Liste (arama) sonuçlarında gösterilen özet — misafire de açık olduğundan iletişim bilgisi İÇERMEZ. */
  private toSummaryDto = (listing: EquipmentWithOwner) => ({
    id: listing.id,
    ownerId: listing.ownerId,
    ownerName: this.ownerName(listing.owner),
    ownerVerified: !!this.ownerProfile(listing.owner)?.phoneVerifiedAt,
    equipmentType: listing.equipmentType,
    capacity: listing.capacity,
    city: listing.city,
    district: listing.district,
    listingType: listing.listingType,
    dailyRate: listing.dailyRate,
    hourlyRate: listing.hourlyRate,
    salePrice: listing.salePrice,
    photoUrl: listing.photoUrl,
    description: listing.description,
    status: listing.status,
    createdAt: listing.createdAt.toISOString(),
  });

  /** Detay — sadece giriş yapmış kullanıcıya gösterilir, iletişim bilgisini içerir. */
  private toDto = (listing: EquipmentWithOwner) => {
    const profile = this.ownerProfile(listing.owner);
    return {
      ...this.toSummaryDto(listing),
      ownerPhone: profile?.phoneVisible ? profile.phone : null,
    };
  };
}
