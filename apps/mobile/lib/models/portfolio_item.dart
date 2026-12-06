class PortfolioItem {
  final String id;
  final String title;
  final List<String> photoUrls;
  final String createdAt;

  const PortfolioItem({
    required this.id,
    required this.title,
    this.photoUrls = const [],
    required this.createdAt,
  });

  factory PortfolioItem.fromJson(Map<String, dynamic> json) => PortfolioItem(
        id: json['id'] as String,
        title: json['title'] as String,
        photoUrls: (json['photoUrls'] as List?)?.cast<String>() ?? const [],
        createdAt: json['createdAt'] as String,
      );
}
