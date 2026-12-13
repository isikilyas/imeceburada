import { ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { TaxonomyService } from "../taxonomy/taxonomy.service";
import { RequestUser } from "../auth/types/request-user";
import { CreateSiteRequestDto } from "./dto/create-site-request.dto";
import { UpdateSiteRequestDto } from "./dto/update-site-request.dto";
import { SearchSiteRequestsDto } from "./dto/search-site-requests.dto";
import { CreateSiteRequestResponseDto } from "./dto/create-site-request-response.dto";
import { UpdateSiteRequestResponseDto } from "./dto/update-site-request-response.dto";

const PROFILE_INCLUDE = { candidateProfile: true, companyProfile: true, subcontractorProfile: true, supplierProfile: true };

const creatorInclude = {
  createdBy: { include: PROFILE_INCLUDE },
  _count: { select: { responses: true } },
};

function resolveName(profiles: {
  candidateProfile: { fullName: string } | null;
  companyProfile: { companyName: string } | null;
  subcontractorProfile: { companyName: string } | null;
  supplierProfile: { companyName: string } | null;
}): string {
  return (
    profiles.companyProfile?.companyName ??
    profiles.subcontractorProfile?.companyName ??
    profiles.supplierProfile?.companyName ??
    profiles.candidateProfile?.fullName ??
    "Kullanıcı"
  );
}

interface SiteRequestWithCreator {
  id: string;
  createdById: string;
  requestType: string;
  tradeCategory: string | null;
  equipmentType: string | null;
  materialCategory: string | null;
  title: string;
  description: string;
  city: string;
  district: string | null;
  latitude: number;
  longitude: number;
  neededCount: number;
  neededBy: Date | null;
  status: string;
  createdAt: Date;
  createdBy: {
    candidateProfile: { fullName: string } | null;
    companyProfile: { companyName: string } | null;
    subcontractorProfile: { companyName: string } | null;
    supplierProfile: { companyName: string } | null;
  };
  _count: { responses: number };
}

@Injectable()
export class SiteRequestsService {
  constructor(
    private prisma: PrismaService,
    private taxonomyService: TaxonomyService,
  ) {}

  async search(query: SearchSiteRequestsDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const where = {
      status: "OPEN" as const,
      ...(query.city ? { city: query.city } : {}),
      ...(query.district ? { district: query.district } : {}),
      ...(query.requestType ? { requestType: query.requestType } : {}),
    };
    const [requests, total] = await Promise.all([
      this.prisma.siteRequest.findMany({
        where,
        include: creatorInclude,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.siteRequest.count({ where }),
    ]);
    return { items: requests.map(this.toDto), total, page, pageSize };
  }

  async findOne(id: string) {
    const request = await this.prisma.siteRequest.findUnique({ where: { id }, include: creatorInclude });
    if (!request) throw new NotFoundException("Çağrı bulunamadı");
    return this.toDto(request);
  }

  async findMine(user: RequestUser) {
    const requests = await this.prisma.siteRequest.findMany({
      where: { createdById: user.id },
      include: creatorInclude,
      orderBy: { createdAt: "desc" },
    });
    return requests.map(this.toDto);
  }

  async create(user: RequestUser, dto: CreateSiteRequestDto) {
    const tradeCategory = dto.tradeCategory
      ? await this.taxonomyService.resolveOrQueueTerm("TRADE_PROFESSION", dto.tradeCategory, user.id)
      : undefined;
    const equipmentType = dto.equipmentType
      ? await this.taxonomyService.resolveOrQueueTerm("EQUIPMENT_TYPE", dto.equipmentType, user.id)
      : undefined;
    const materialCategory = dto.materialCategory
      ? await this.taxonomyService.resolveOrQueueTerm("MATERIAL_CATEGORY_ITEM", dto.materialCategory, user.id)
      : undefined;
    const request = await this.prisma.siteRequest.create({
      data: {
        ...dto,
        ...(tradeCategory ? { tradeCategory } : {}),
        ...(equipmentType ? { equipmentType } : {}),
        ...(materialCategory ? { materialCategory } : {}),
        neededBy: dto.neededBy ? new Date(dto.neededBy) : null,
        createdById: user.id,
      },
      include: creatorInclude,
    });
    return this.toDto(request);
  }

  async update(user: RequestUser, id: string, dto: UpdateSiteRequestDto) {
    const request = await this.prisma.siteRequest.findUnique({ where: { id } });
    if (!request) throw new NotFoundException("Çağrı bulunamadı");
    if (request.createdById !== user.id) throw new ForbiddenException("Bu çağrıyı düzenleme yetkiniz yok");

    const updated = await this.prisma.siteRequest.update({ where: { id }, data: dto, include: creatorInclude });
    return this.toDto(updated);
  }

  async respond(user: RequestUser, siteRequestId: string, dto: CreateSiteRequestResponseDto) {
    const request = await this.prisma.siteRequest.findUnique({ where: { id: siteRequestId } });
    if (!request || request.status !== "OPEN") throw new NotFoundException("Çağrı bulunamadı veya kapalı");

    const existing = await this.prisma.siteRequestResponse.findUnique({
      where: { siteRequestId_responderId: { siteRequestId, responderId: user.id } },
    });
    if (existing) throw new ConflictException("Bu çağrıya zaten yanıt verdiniz");

    const response = await this.prisma.siteRequestResponse.create({
      data: { siteRequestId, responderId: user.id, message: dto.message },
      include: { responder: { include: PROFILE_INCLUDE } },
    });
    return this.responseToDto(response);
  }

  async listResponses(user: RequestUser, siteRequestId: string) {
    const request = await this.prisma.siteRequest.findUnique({ where: { id: siteRequestId } });
    if (!request) throw new NotFoundException("Çağrı bulunamadı");
    if (request.createdById !== user.id) throw new ForbiddenException("Bu çağrının yanıtlarını görme yetkiniz yok");

    const responses = await this.prisma.siteRequestResponse.findMany({
      where: { siteRequestId },
      include: { responder: { include: PROFILE_INCLUDE } },
      orderBy: { createdAt: "desc" },
    });
    return responses.map(this.responseToDto);
  }

  async updateResponseStatus(user: RequestUser, responseId: string, dto: UpdateSiteRequestResponseDto) {
    const response = await this.prisma.siteRequestResponse.findUnique({
      where: { id: responseId },
      include: { siteRequest: true },
    });
    if (!response) throw new NotFoundException("Yanıt bulunamadı");
    if (response.siteRequest.createdById !== user.id) throw new ForbiddenException("Bu yanıtı güncelleme yetkiniz yok");

    const updated = await this.prisma.siteRequestResponse.update({
      where: { id: responseId },
      data: { status: dto.status },
      include: { responder: { include: PROFILE_INCLUDE } },
    });
    return this.responseToDto(updated);
  }

  private toDto = (request: SiteRequestWithCreator) => ({
    id: request.id,
    createdById: request.createdById,
    createdByName: resolveName(request.createdBy),
    requestType: request.requestType,
    tradeCategory: request.tradeCategory,
    equipmentType: request.equipmentType,
    materialCategory: request.materialCategory,
    title: request.title,
    description: request.description,
    city: request.city,
    district: request.district,
    latitude: request.latitude,
    longitude: request.longitude,
    neededCount: request.neededCount,
    neededBy: request.neededBy ? request.neededBy.toISOString() : null,
    status: request.status,
    createdAt: request.createdAt.toISOString(),
    responseCount: request._count.responses,
  });

  private responseToDto = (response: {
    id: string;
    siteRequestId: string;
    responderId: string;
    message: string | null;
    status: string;
    createdAt: Date;
    responder: {
      candidateProfile: { fullName: string } | null;
      companyProfile: { companyName: string } | null;
      subcontractorProfile: { companyName: string } | null;
      supplierProfile: { companyName: string } | null;
    };
  }) => ({
    id: response.id,
    siteRequestId: response.siteRequestId,
    responderId: response.responderId,
    responderName: resolveName(response.responder),
    message: response.message,
    status: response.status,
    createdAt: response.createdAt.toISOString(),
  });
}
