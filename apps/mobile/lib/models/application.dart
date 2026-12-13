class JobApplication {
  final String id;
  final String jobId;
  final String jobTitle;
  // Başvuran aday mı (CANDIDATE) yoksa taşeron firma mı (SUBCONTRACTOR) — bkz.
  // apps/api ApplicationDto. API eskiden sadece adayları destekliyordu ve bu
  // alanlar candidateId/candidateName idi; taşeron firma başvuruları eklenince
  // applicantType/applicantId/applicantName olarak genelleştirildi.
  final String applicantType;
  final String applicantId;
  final String applicantName;
  // Başvuranın telefonu — sadece ilanı açan taraf görür, başvuran kendi
  // rızasıyla paylaşmışsa (phoneVisible) dolu gelir.
  final String? applicantPhone;
  final String status; // PENDING | REVIEWED | ACCEPTED | REJECTED
  final int? expectedWage;
  final int? offeredWage;
  final bool hasResume;
  final String createdAt;

  const JobApplication({
    required this.id,
    required this.jobId,
    required this.jobTitle,
    required this.applicantType,
    required this.applicantId,
    required this.applicantName,
    this.applicantPhone,
    required this.status,
    this.expectedWage,
    this.offeredWage,
    this.hasResume = false,
    required this.createdAt,
  });

  factory JobApplication.fromJson(Map<String, dynamic> json) => JobApplication(
        id: json['id'] as String,
        jobId: json['jobId'] as String,
        jobTitle: json['jobTitle'] as String,
        applicantType: json['applicantType'] as String,
        applicantId: json['applicantId'] as String,
        applicantName: json['applicantName'] as String,
        applicantPhone: json['applicantPhone'] as String?,
        status: json['status'] as String,
        expectedWage: json['expectedWage'] as int?,
        offeredWage: json['offeredWage'] as int?,
        hasResume: json['hasResume'] as bool? ?? false,
        createdAt: json['createdAt'] as String,
      );
}