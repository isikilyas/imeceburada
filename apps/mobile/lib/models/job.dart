import 'portfolio_item.dart';

class JobPosting {
  final String id;
  final String companyId;
  final String companyName;
  final bool companyVerified;
  final String title;
  final String listingType;
  final String tradeCategory;
  final String city;
  final String? district;
  final String employmentType;
  final int? salaryMin;
  final int? salaryMax;
  final String description;
  final String status;
  final String createdAt;
  final List<PortfolioItem> companyPortfolioItems;
  final double? averageRating;
  final int? reviewCount;

  const JobPosting({
    required this.id,
    required this.companyId,
    required this.companyName,
    this.companyVerified = false,
    required this.title,
    required this.listingType,
    required this.tradeCategory,
    required this.city,
    this.district,
    required this.employmentType,
    this.salaryMin,
    this.salaryMax,
    required this.description,
    required this.status,
    required this.createdAt,
    this.companyPortfolioItems = const [],
    this.averageRating,
    this.reviewCount,
  });

  factory JobPosting.fromJson(Map<String, dynamic> json) => JobPosting(
        id: json['id'] as String,
        companyId: json['companyId'] as String,
        companyName: json['companyName'] as String,
        companyVerified: json['companyVerified'] as bool? ?? false,
        title: json['title'] as String,
        listingType: json['listingType'] as String? ?? 'PERSONNEL',
        tradeCategory: json['tradeCategory'] as String,
        city: json['city'] as String,
        district: json['district'] as String?,
        employmentType: json['employmentType'] as String,
        salaryMin: json['salaryMin'] as int?,
        salaryMax: json['salaryMax'] as int?,
        description: json['description'] as String,
        status: json['status'] as String,
        createdAt: json['createdAt'] as String,
        companyPortfolioItems: (json['companyPortfolioItems'] as List?)
                ?.map((e) => PortfolioItem.fromJson(e as Map<String, dynamic>))
                .toList() ??
            const [],
        averageRating: (json['averageRating'] as num?)?.toDouble(),
        reviewCount: json['reviewCount'] as int?,
      );
}