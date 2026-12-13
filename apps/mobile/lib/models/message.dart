class ConversationSummary {
  final String id;
  final String applicationId;
  final String jobId;
  final String jobTitle;
  final String applicantName;
  final String companyName;
  final bool isPoster;
  final String? lastMessageBody;
  final String? lastMessageAt;
  final int unreadCount;
  final String updatedAt;

  const ConversationSummary({
    required this.id,
    required this.applicationId,
    required this.jobId,
    required this.jobTitle,
    required this.applicantName,
    required this.companyName,
    required this.isPoster,
    this.lastMessageBody,
    this.lastMessageAt,
    required this.unreadCount,
    required this.updatedAt,
  });

  factory ConversationSummary.fromJson(Map<String, dynamic> json) => ConversationSummary(
        id: json['id'] as String,
        applicationId: json['applicationId'] as String,
        jobId: json['jobId'] as String,
        jobTitle: json['jobTitle'] as String,
        applicantName: json['applicantName'] as String,
        companyName: json['companyName'] as String,
        isPoster: json['isPoster'] as bool,
        lastMessageBody: json['lastMessageBody'] as String?,
        lastMessageAt: json['lastMessageAt'] as String?,
        unreadCount: json['unreadCount'] as int,
        updatedAt: json['updatedAt'] as String,
      );
}

class ChatMessage {
  final String id;
  final String conversationId;
  final String senderId;
  final bool isMine;
  final String body;
  final String? readAt;
  final String createdAt;

  const ChatMessage({
    required this.id,
    required this.conversationId,
    required this.senderId,
    required this.isMine,
    required this.body,
    this.readAt,
    required this.createdAt,
  });

  factory ChatMessage.fromJson(Map<String, dynamic> json) => ChatMessage(
        id: json['id'] as String,
        conversationId: json['conversationId'] as String,
        senderId: json['senderId'] as String,
        isMine: json['isMine'] as bool,
        body: json['body'] as String,
        readAt: json['readAt'] as String?,
        createdAt: json['createdAt'] as String,
      );
}
