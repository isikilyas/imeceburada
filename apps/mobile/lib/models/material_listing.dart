class MaterialListing {
  final String id;
  final String supplierId;
  final String supplierName;
  final String? supplierPhone;
  final String? supplierEmail;
  final bool supplierVerified;
  final String materialType;
  final String unit;
  final String city;
  final String? district;
  final int price;
  final List<String> photoUrls;
  final String description;
  final String status;
  final String createdAt;

  const MaterialListing({
    required this.id,
    required this.supplierId,
    required this.supplierName,
    this.supplierPhone,
    this.supplierEmail,
    this.supplierVerified = false,
    required this.materialType,
    required this.unit,
    required this.city,
    this.district,
    required this.price,
    this.photoUrls = const [],
    required this.description,
    required this.status,
    required this.createdAt,
  });

  factory MaterialListing.fromJson(Map<String, dynamic> json) => MaterialListing(
        id: json['id'] as String,
        supplierId: json['supplierId'] as String,
        supplierName: json['supplierName'] as String,
        supplierPhone: json['supplierPhone'] as String?,
        supplierEmail: json['supplierEmail'] as String?,
        supplierVerified: json['supplierVerified'] as bool? ?? false,
        materialType: json['materialType'] as String,
        unit: json['unit'] as String,
        city: json['city'] as String,
        district: json['district'] as String?,
        price: json['price'] as int,
        photoUrls: (json['photoUrls'] as List?)?.cast<String>() ?? const [],
        description: json['description'] as String,
        status: json['status'] as String,
        createdAt: json['createdAt'] as String,
      );
}