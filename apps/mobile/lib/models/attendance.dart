class AttendanceSummary {
  final int presentDays;
  final int halfDays;
  final int absentDays;
  final double effectiveDays;
  final int totalAdvances;
  final int? grossEntitlement;
  final int? netEntitlement;

  const AttendanceSummary({
    required this.presentDays,
    required this.halfDays,
    required this.absentDays,
    required this.effectiveDays,
    required this.totalAdvances,
    this.grossEntitlement,
    this.netEntitlement,
  });

  factory AttendanceSummary.fromJson(Map<String, dynamic> json) => AttendanceSummary(
        presentDays: json['presentDays'] as int,
        halfDays: json['halfDays'] as int,
        absentDays: json['absentDays'] as int,
        effectiveDays: (json['effectiveDays'] as num).toDouble(),
        totalAdvances: json['totalAdvances'] as int,
        grossEntitlement: json['grossEntitlement'] as int?,
        netEntitlement: json['netEntitlement'] as int?,
      );
}

class ConstructionSite {
  final String id;
  final String name;
  final String city;
  final String? district;
  final String? address;
  final int workerCount;

  const ConstructionSite({
    required this.id,
    required this.name,
    required this.city,
    this.district,
    this.address,
    required this.workerCount,
  });

  factory ConstructionSite.fromJson(Map<String, dynamic> json) => ConstructionSite(
        id: json['id'] as String,
        name: json['name'] as String,
        city: json['city'] as String,
        district: json['district'] as String?,
        address: json['address'] as String?,
        workerCount: (json['_count'] as Map<String, dynamic>?)?['workers'] as int? ?? 0,
      );
}

class AttendanceWorker {
  final String id;
  final String fullName;
  final String? tradeCategory;
  final int? dailyWage;
  final AttendanceSummary summary;

  const AttendanceWorker({
    required this.id,
    required this.fullName,
    this.tradeCategory,
    this.dailyWage,
    required this.summary,
  });

  factory AttendanceWorker.fromJson(Map<String, dynamic> json) => AttendanceWorker(
        id: json['id'] as String,
        fullName: json['fullName'] as String,
        tradeCategory: json['tradeCategory'] as String?,
        dailyWage: json['dailyWage'] as int?,
        summary: AttendanceSummary.fromJson(json['summary'] as Map<String, dynamic>),
      );
}

class ConstructionSiteDetail {
  final String id;
  final String name;
  final String city;
  final String? district;
  final String? address;
  final List<AttendanceWorker> workers;

  const ConstructionSiteDetail({
    required this.id,
    required this.name,
    required this.city,
    this.district,
    this.address,
    required this.workers,
  });

  factory ConstructionSiteDetail.fromJson(Map<String, dynamic> json) => ConstructionSiteDetail(
        id: json['id'] as String,
        name: json['name'] as String,
        city: json['city'] as String,
        district: json['district'] as String?,
        address: json['address'] as String?,
        workers: (json['workers'] as List)
            .map((w) => AttendanceWorker.fromJson(w as Map<String, dynamic>))
            .toList(),
      );
}

class AttendanceEntry {
  final String date; // "YYYY-MM-DD..." ISO
  final String status; // PRESENT | HALF_DAY | ABSENT
  final String? note;

  const AttendanceEntry({required this.date, required this.status, this.note});

  factory AttendanceEntry.fromJson(Map<String, dynamic> json) => AttendanceEntry(
        date: json['date'] as String,
        status: json['status'] as String,
        note: json['note'] as String?,
      );
}

class AttendanceAdvance {
  final String id;
  final int amount;
  final String date;
  final String? note;

  const AttendanceAdvance({required this.id, required this.amount, required this.date, this.note});

  factory AttendanceAdvance.fromJson(Map<String, dynamic> json) => AttendanceAdvance(
        id: json['id'] as String,
        amount: json['amount'] as int,
        date: json['date'] as String,
        note: json['note'] as String?,
      );
}

class AttendanceWorkerDetail {
  final String id;
  final String fullName;
  final String? tradeCategory;
  final int? dailyWage;
  final List<AttendanceEntry> entries;
  final List<AttendanceAdvance> advances;
  final AttendanceSummary summary;

  const AttendanceWorkerDetail({
    required this.id,
    required this.fullName,
    this.tradeCategory,
    this.dailyWage,
    required this.entries,
    required this.advances,
    required this.summary,
  });

  factory AttendanceWorkerDetail.fromJson(Map<String, dynamic> json) => AttendanceWorkerDetail(
        id: json['id'] as String,
        fullName: json['fullName'] as String,
        tradeCategory: json['tradeCategory'] as String?,
        dailyWage: json['dailyWage'] as int?,
        entries: (json['entries'] as List)
            .map((e) => AttendanceEntry.fromJson(e as Map<String, dynamic>))
            .toList(),
        advances: (json['advances'] as List)
            .map((a) => AttendanceAdvance.fromJson(a as Map<String, dynamic>))
            .toList(),
        summary: AttendanceSummary.fromJson(json['summary'] as Map<String, dynamic>),
      );
}
