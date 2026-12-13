import 'portfolio_item.dart';

class SubcontractorDirectoryEntry {
  final String id;
  final String companyName;
  final String city;
  final String? district;
  final List<String> tradeCategories;
  final String accountCategory;
  final String? description;

  const SubcontractorDirectoryEntry({
    required this.id,
    required this.companyName,
    required this.city,
    this.district,
    required this.tradeCategories,
    required this.accountCategory,
    this.description,
  });

  factory SubcontractorDirectoryEntry.fromJson(Map<String, dynamic> json) => SubcontractorDirectoryEntry(
        id: json['id'] as String,
        companyName: json['companyName'] as String,
        city: json['city'] as String,
        district: json['district'] as String?,
        tradeCategories: (json['tradeCategories'] as List?)?.map((e) => e as String).toList() ?? [],
        accountCategory: json['accountCategory'] as String,
        description: json['description'] as String?,
      );
}

class SubcontractorDirectoryDetail extends SubcontractorDirectoryEntry {
  final String? phone;
  // Taşeronun telefonu paylaşmaya rıza gösterip göstermediği — phone null olsa da bu true
  // olabilir (görüntüleyenin üyelik türü iletişim bilgisi görmeye uygun değilse).
  final bool phoneVisible;
  final List<PortfolioItem> portfolioItems;

  const SubcontractorDirectoryDetail({
    required super.id,
    required super.companyName,
    required super.city,
    super.district,
    required super.tradeCategories,
    required super.accountCategory,
    super.description,
    this.phone,
    this.phoneVisible = false,
    this.portfolioItems = const [],
  });

  factory SubcontractorDirectoryDetail.fromJson(Map<String, dynamic> json) => SubcontractorDirectoryDetail(
        id: json['id'] as String,
        companyName: json['companyName'] as String,
        city: json['city'] as String,
        district: json['district'] as String?,
        tradeCategories: (json['tradeCategories'] as List?)?.map((e) => e as String).toList() ?? [],
        accountCategory: json['accountCategory'] as String,
        description: json['description'] as String?,
        phone: json['phone'] as String?,
        phoneVisible: json['phoneVisible'] as bool? ?? false,
        portfolioItems: (json['portfolioItems'] as List?)
                ?.map((e) => PortfolioItem.fromJson(e as Map<String, dynamic>))
                .toList() ??
            const [],
      );
}

class SubcontractorProfile {
  final String id;
  final String? logoUrl;
  final String companyName;
  final String accountCategory;
  final String? phone;
  final String city;
  final String? district;
  final List<String> tradeCategories;
  final String? description;
  final bool isPublic;
  final bool phoneVisible;
  final String membershipStatus;
  final int? serviceRadiusKm;
  final bool notifyByEmail;

  const SubcontractorProfile({
    required this.id,
    this.logoUrl,
    required this.companyName,
    required this.accountCategory,
    this.phone,
    required this.city,
    this.district,
    required this.tradeCategories,
    this.description,
    required this.isPublic,
    this.phoneVisible = false,
    required this.membershipStatus,
    this.serviceRadiusKm,
    this.notifyByEmail = true,
  });

  factory SubcontractorProfile.fromJson(Map<String, dynamic> json) => SubcontractorProfile(
        id: json['id'] as String,
        logoUrl: json['logoUrl'] as String?,
        companyName: json['companyName'] as String,
        accountCategory: json['accountCategory'] as String,
        phone: json['phone'] as String?,
        city: json['city'] as String,
        district: json['district'] as String?,
        tradeCategories: (json['tradeCategories'] as List?)?.map((e) => e as String).toList() ?? [],
        description: json['description'] as String?,
        isPublic: json['isPublic'] as bool? ?? true,
        phoneVisible: json['phoneVisible'] as bool? ?? false,
        membershipStatus: json['membershipStatus'] as String? ?? 'NONE',
        serviceRadiusKm: json['serviceRadiusKm'] as int?,
        notifyByEmail: json['notifyByEmail'] as bool? ?? true,
      );
}