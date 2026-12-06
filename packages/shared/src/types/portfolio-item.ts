export interface PortfolioItemDto {
  id: string;
  title: string;
  photoUrls: string[];
  createdAt: string;
}

export interface CreatePortfolioItemInput {
  title: string;
}
