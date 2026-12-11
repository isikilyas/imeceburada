/// worker.payUnit == DAILY ise günlük giriş 0 / 0,5 / 1 / 1,5 / 2 yevmiye
/// çarpanıyla yapılır — yarım gün, tam gün, bir buçuk ve çift/fazla mesai
/// yevmiyesini tek bir ondalık değerle ifade eder.
const List<double> attendanceDayCountOptions = [0, 0.5, 1, 1.5, 2];

class AttendanceSummary {
  final int workedDays;
  final int absentDays;
  final double effectiveDays;
  final double totalHours;
  final int totalAdvances;
  final int? grossEntitlement;
  final int? netEntitlement;

  const AttendanceSummary({
    required this.workedDays,
    required this.absentDays,
    required this.effectiveDays,
    required this.totalHours,
    required this.totalAdvances,
    this.grossEntitlement,
    this.netEntitlement,
  });

  factory AttendanceSummary.fromJson(Map<String, dynamic> json) => AttendanceSummary(
        workedDays: json['workedDays'] as int,
        absentDays: json['absentDays'] as int,
        effectiveDays: (json['effectiveDays'] as num).toDouble(),
        totalHours: (json['totalHours'] as num?)?.toDouble() ?? 0,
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

/// Yevmiye (günlük) ya da saatlik ücretlendirme — iş makinesi operatörü gibi
/// saatlik çalışanlar için HOURLY, diğer tüm çalışan/ekip kayıtları için
/// varsayılan olarak DAILY.
enum PayUnit {
  daily,
  hourly;

  static PayUnit fromJson(String value) => value == 'HOURLY' ? PayUnit.hourly : PayUnit.daily;
  String toJson() => this == PayUnit.hourly ? 'HOURLY' : 'DAILY';
}

class AttendanceWorker {
  final String id;
  final String fullName;
  final String? tradeCategory;
  final int? wageRate;
  final PayUnit payUnit;
  final AttendanceSummary summary;

  const AttendanceWorker({
    required this.id,
    required this.fullName,
    this.tradeCategory,
    this.wageRate,
    required this.payUnit,
    required this.summary,
  });

  factory AttendanceWorker.fromJson(Map<String, dynamic> json) => AttendanceWorker(
        id: json['id'] as String,
        fullName: json['fullName'] as String,
        tradeCategory: json['tradeCategory'] as String?,
        wageRate: json['wageRate'] as int?,
        payUnit: PayUnit.fromJson(json['payUnit'] as String? ?? 'DAILY'),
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
  final double? dayCount; // 0 / 0.5 / 1 / 1.5 / 2 — sadece DAILY'de
  final double? hours; // sadece HOURLY'de
  final String? note;

  const AttendanceEntry({required this.date, this.dayCount, this.hours, this.note});

  factory AttendanceEntry.fromJson(Map<String, dynamic> json) => AttendanceEntry(
        date: json['date'] as String,
        dayCount: (json['dayCount'] as num?)?.toDouble(),
        hours: (json['hours'] as num?)?.toDouble(),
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
  final int? wageRate;
  final PayUnit payUnit;
  final List<AttendanceEntry> entries;
  final List<AttendanceAdvance> advances;
  final AttendanceSummary summary;

  const AttendanceWorkerDetail({
    required this.id,
    required this.fullName,
    this.tradeCategory,
    this.wageRate,
    required this.payUnit,
    required this.entries,
    required this.advances,
    required this.summary,
  });

  factory AttendanceWorkerDetail.fromJson(Map<String, dynamic> json) => AttendanceWorkerDetail(
        id: json['id'] as String,
        fullName: json['fullName'] as String,
        tradeCategory: json['tradeCategory'] as String?,
        wageRate: json['wageRate'] as int?,
        payUnit: PayUnit.fromJson(json['payUnit'] as String? ?? 'DAILY'),
        entries: (json['entries'] as List)
            .map((e) => AttendanceEntry.fromJson(e as Map<String, dynamic>))
            .toList(),
        advances: (json['advances'] as List)
            .map((a) => AttendanceAdvance.fromJson(a as Map<String, dynamic>))
            .toList(),
        summary: AttendanceSummary.fromJson(json['summary'] as Map<String, dynamic>),
      );
}
