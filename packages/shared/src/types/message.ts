export interface MessageDto {
  id: string;
  conversationId: string;
  senderId: string;
  /** İsteği yapan kullanıcı açısından — kendi gönderdiği mesaj mı. */
  isMine: boolean;
  body: string;
  readAt: string | null;
  createdAt: string;
}

export interface ConversationSummaryDto {
  id: string;
  applicationId: string;
  jobId: string;
  jobTitle: string;
  /** Aday adı ya da taşeron firma adı — hangisi konuşmanın başvuran tarafıysa. */
  applicantName: string;
  /** İlanı açan tarafın adı — firma ya da (kendi ekibi için ilan açan) taşeron. */
  companyName: string;
  /** Konuşmayı görüntüleyen kullanıcı ilanı açan taraf mı (true) yoksa başvuran taraf mı (false)? Taşeronlar her ikisi de olabileceğinden role göre değil bu alana göre karar verilmeli. */
  isPoster: boolean;
  lastMessageBody: string | null;
  lastMessageAt: string | null;
  unreadCount: number;
  updatedAt: string;
}

export interface SendMessageInput {
  body: string;
}
