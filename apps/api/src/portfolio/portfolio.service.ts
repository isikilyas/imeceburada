import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { unlink } from "fs/promises";
import { join } from "path";
import { PrismaService } from "../prisma/prisma.service";
import { UsersService } from "../users/users.service";
import { RequestUser } from "../auth/types/request-user";
import { CreatePortfolioItemDto } from "./dto/create-portfolio-item.dto";

export const MAX_PORTFOLIO_PHOTOS_PER_ITEM = 4;
const MAX_PORTFOLIO_ITEMS: Record<"COMPANY" | "SUBCONTRACTOR", number> = {
  COMPANY: 4,
  SUBCONTRACTOR: 5,
};

interface OwnerScope {
  companyId?: string;
  subcontractorId?: string;
}

@Injectable()
export class PortfolioService {
  constructor(
    private prisma: PrismaService,
    private usersService: UsersService,
  ) {}

  private async getOwnerScope(user: RequestUser): Promise<OwnerScope> {
    if (user.role === "COMPANY") {
      return { companyId: await this.usersService.getCompanyProfileIdForUser(user.id) };
    }
    if (user.role === "SUBCONTRACTOR") {
      return { subcontractorId: await this.usersService.getSubcontractorProfileIdForUser(user.id) };
    }
    throw new ForbiddenException("Bu özellik yalnızca firma ve taşeron hesapları içindir");
  }

  private maxItemsFor(user: RequestUser): number {
    return MAX_PORTFOLIO_ITEMS[user.role as "COMPANY" | "SUBCONTRACTOR"] ?? 4;
  }

  async findMine(user: RequestUser) {
    const scope = await this.getOwnerScope(user);
    const items = await this.prisma.portfolioItem.findMany({ where: scope, orderBy: { createdAt: "desc" } });
    return items.map(this.toDto);
  }

  async create(user: RequestUser, dto: CreatePortfolioItemDto) {
    const scope = await this.getOwnerScope(user);
    const count = await this.prisma.portfolioItem.count({ where: scope });
    if (count >= this.maxItemsFor(user)) {
      throw new BadRequestException(`En fazla ${this.maxItemsFor(user)} referans proje ekleyebilirsin`);
    }
    const item = await this.prisma.portfolioItem.create({ data: { ...scope, title: dto.title } });
    return this.toDto(item);
  }

  async remove(user: RequestUser, id: string) {
    const item = await this.findOwned(user, id);
    await Promise.all(item.photoUrls.map((url) => unlink(join(process.cwd(), url)).catch(() => undefined)));
    await this.prisma.portfolioItem.delete({ where: { id } });
    return { success: true };
  }

  async addPhotos(user: RequestUser, id: string, filenames: string[]) {
    const item = await this.findOwned(user, id);
    if (item.photoUrls.length + filenames.length > MAX_PORTFOLIO_PHOTOS_PER_ITEM) {
      throw new BadRequestException(`Bir projeye en fazla ${MAX_PORTFOLIO_PHOTOS_PER_ITEM} görsel eklenebilir`);
    }
    const newUrls = filenames.map((filename) => `/uploads/portfolio/${filename}`);
    const updated = await this.prisma.portfolioItem.update({
      where: { id },
      data: { photoUrls: [...item.photoUrls, ...newUrls] },
    });
    return this.toDto(updated);
  }

  async removePhoto(user: RequestUser, id: string, url: string) {
    const item = await this.findOwned(user, id);
    if (item.photoUrls.includes(url)) {
      await unlink(join(process.cwd(), url)).catch(() => undefined);
    }
    const updated = await this.prisma.portfolioItem.update({
      where: { id },
      data: { photoUrls: item.photoUrls.filter((u) => u !== url) },
    });
    return this.toDto(updated);
  }

  private async findOwned(user: RequestUser, id: string) {
    const scope = await this.getOwnerScope(user);
    const item = await this.prisma.portfolioItem.findUnique({ where: { id } });
    if (!item) throw new NotFoundException("Proje bulunamadı");
    const owns = (scope.companyId && item.companyId === scope.companyId) ||
      (scope.subcontractorId && item.subcontractorId === scope.subcontractorId);
    if (!owns) throw new ForbiddenException("Bu projeyi düzenleme yetkiniz yok");
    return item;
  }

  private toDto = (item: { id: string; title: string; photoUrls: string[]; createdAt: Date }) => ({
    id: item.id,
    title: item.title,
    photoUrls: item.photoUrls,
    createdAt: item.createdAt.toISOString(),
  });
}
