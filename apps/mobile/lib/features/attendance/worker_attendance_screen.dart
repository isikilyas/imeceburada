import 'package:flutter/material.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:printing/printing.dart';
import 'package:provider/provider.dart';
import '../../core/api_client.dart';
import '../../core/auth_store.dart';
import '../../core/locale_store.dart';
import '../../models/attendance.dart';
import '../../theme/app_theme.dart';
import '../../widgets/month_switcher.dart';
import 'new_advance_screen.dart';

Color _dayCountColor(double? dayCount) {
  if (dayCount == null) return AppColors.ink700;
  if (dayCount == 0) return AppColors.red400;
  if (dayCount == 0.5) return AppColors.gold400;
  if (dayCount == 1) return AppColors.green400;
  if (dayCount == 1.5) return AppColors.blue400;
  return AppColors.purple400;
}

String _dayCountLegendKey(double value) {
  if (value == 0) return 'attendance.calendarLegendAbsent';
  if (value == 0.5) return 'attendance.calendarLegendHalf';
  if (value == 1) return 'attendance.calendarLegendFull';
  if (value == 1.5) return 'attendance.calendarLegendOneHalf';
  return 'attendance.calendarLegendDouble';
}

String _formatDayCount(double value) => value == value.roundToDouble() ? '${value.toInt()}' : value.toString().replaceAll('.', ',');

class WorkerAttendanceScreen extends StatefulWidget {
  final String workerId;
  final String workerName;
  const WorkerAttendanceScreen({super.key, required this.workerId, required this.workerName});

  @override
  State<WorkerAttendanceScreen> createState() => _WorkerAttendanceScreenState();
}

class _WorkerAttendanceScreenState extends State<WorkerAttendanceScreen> {
  bool _isLoading = true;
  String? _error;
  AttendanceWorkerDetail? _worker;
  String _month = currentMonth();
  String? _editingDate;
  final _hoursController = TextEditingController();
  bool _isDayActionPending = false;
  String? _deletingAdvanceId;

  void _showActionError(Object err) {
    final t = context.read<LocaleStore>().t;
    final message = err is ApiException ? err.message : t('attendance.actionFailed');
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(message)));
    }
  }

  @override
  void dispose() {
    _hoursController.dispose();
    super.dispose();
  }

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _isLoading = true;
      _error = null;
    });
    try {
      final raw = await context
          .read<AuthStore>()
          .authorizedGet('/attendance/workers/${widget.workerId}', query: {'month': _month});
      setState(() => _worker = AttendanceWorkerDetail.fromJson(raw as Map<String, dynamic>));
    } on ApiException catch (e) {
      setState(() => _error = e.message);
    } catch (_) {
      setState(() => _error = context.read<LocaleStore>().t('attendance.connectionError'));
    } finally {
      setState(() => _isLoading = false);
    }
  }

  void _onDayTap(String dateStr, double? currentHours) {
    setState(() {
      if (_editingDate == dateStr) {
        _editingDate = null;
      } else {
        _editingDate = dateStr;
        _hoursController.text = currentHours != null ? '$currentHours' : '';
      }
    });
  }

  Future<void> _selectDayCount(String dateStr, double value) async {
    if (_isDayActionPending) return;
    setState(() => _isDayActionPending = true);
    try {
      await context.read<AuthStore>().authorizedPut('/attendance/workers/${widget.workerId}/entries/$dateStr', body: {'dayCount': value});
      if (mounted) setState(() => _editingDate = null);
      await _load();
    } catch (err) {
      _showActionError(err);
    } finally {
      if (mounted) setState(() => _isDayActionPending = false);
    }
  }

  Future<void> _saveHours() async {
    if (_isDayActionPending) return;
    final date = _editingDate;
    if (date == null) return;
    final hours = double.tryParse(_hoursController.text.trim());
    if (hours == null) return;
    setState(() => _isDayActionPending = true);
    try {
      await context.read<AuthStore>().authorizedPut('/attendance/workers/${widget.workerId}/entries/$date', body: {'hours': hours});
      if (mounted) setState(() => _editingDate = null);
      await _load();
    } catch (err) {
      _showActionError(err);
    } finally {
      if (mounted) setState(() => _isDayActionPending = false);
    }
  }

  Future<void> _clearDay() async {
    if (_isDayActionPending) return;
    final date = _editingDate;
    if (date == null) return;
    setState(() => _isDayActionPending = true);
    try {
      await context.read<AuthStore>().authorizedDelete('/attendance/workers/${widget.workerId}/entries/$date');
      if (mounted) setState(() => _editingDate = null);
      await _load();
    } catch (err) {
      _showActionError(err);
    } finally {
      if (mounted) setState(() => _isDayActionPending = false);
    }
  }

  Future<void> _deleteAdvance(String advanceId) async {
    final t = context.read<LocaleStore>().t;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        content: Text(t('attendance.deleteAdvanceConfirm')),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: Text(t('attendance.cancelButton'))),
          TextButton(onPressed: () => Navigator.pop(ctx, true), child: Text(t('attendance.deleteButton'))),
        ],
      ),
    );
    if (confirmed != true || !mounted || _deletingAdvanceId != null) return;
    setState(() => _deletingAdvanceId = advanceId);
    try {
      await context.read<AuthStore>().authorizedDelete('/attendance/advances/$advanceId');
      await _load();
    } catch (err) {
      _showActionError(err);
    } finally {
      if (mounted) setState(() => _deletingAdvanceId = null);
    }
  }

  Future<void> _openNewAdvance() async {
    final created = await Navigator.of(context).push<bool>(
      MaterialPageRoute(builder: (_) => NewAdvanceScreen(workerId: widget.workerId)),
    );
    if (created == true) _load();
  }

  Future<pw.Document> _buildPdf() async {
    final t = context.read<LocaleStore>().t;
    final worker = _worker!;
    final isHourly = worker.payUnit == PayUnit.hourly;
    final rows = [
      [
        isHourly ? t('attendance.totalHoursLabel') : t('attendance.effectiveDaysLabel'),
        isHourly ? '${worker.summary.totalHours}' : '${worker.summary.effectiveDays}',
      ],
      [t('attendance.grossEntitlementLabel'), worker.summary.grossEntitlement != null ? '${worker.summary.grossEntitlement} ₺' : '—'],
      [t('attendance.netEntitlementFinalLabel'), worker.summary.netEntitlement != null ? '${worker.summary.netEntitlement} ₺' : '—'],
    ];
    final doc = pw.Document();
    doc.addPage(
      pw.Page(
        build: (context) => pw.Column(
          crossAxisAlignment: pw.CrossAxisAlignment.start,
          children: [
            pw.Text(widget.workerName, style: const pw.TextStyle(fontSize: 18, fontWeight: pw.FontWeight.bold)),
            pw.SizedBox(height: 4),
            pw.Text(_month, style: const pw.TextStyle(fontSize: 11)),
            pw.SizedBox(height: 12),
            ...rows.map(
              (row) => pw.Padding(
                padding: const pw.EdgeInsets.symmetric(vertical: 3),
                child: pw.Row(
                  mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
                  children: [pw.Text(row[0]), pw.Text(row[1], style: const pw.TextStyle(fontWeight: pw.FontWeight.bold))],
                ),
              ),
            ),
            pw.SizedBox(height: 12),
            pw.Text(t('attendance.disclaimerBody'), style: const pw.TextStyle(fontSize: 9)),
          ],
        ),
      ),
    );
    return doc;
  }

  Future<void> _printPdf() async {
    final doc = await _buildPdf();
    await Printing.layoutPdf(onLayout: (_) => doc.save());
  }

  Future<void> _sharePdf() async {
    final doc = await _buildPdf();
    final bytes = await doc.save();
    await Printing.sharePdf(bytes: bytes, filename: 'puantaj-${widget.workerName.replaceAll(RegExp(r'\s+'), '-')}-$_month.pdf');
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    final worker = _worker;

    return Scaffold(
      appBar: AppBar(
        title: Text(widget.workerName),
        actions: _worker == null
            ? null
            : [
                IconButton(onPressed: _printPdf, icon: const Icon(Icons.print_outlined), tooltip: t('attendance.printButton')),
                IconButton(onPressed: _sharePdf, icon: const Icon(Icons.share_outlined), tooltip: t('attendance.shareButton')),
              ],
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(child: Text(_error!, style: const TextStyle(color: AppColors.red400)))
              : RefreshIndicator(
                  onRefresh: _load,
                  child: ListView(
                    padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
                    children: [
                      Align(alignment: Alignment.centerRight, child: MonthSwitcher(month: _month, onChanged: (m) => setState(() { _month = m; _load(); }))),
                      const SizedBox(height: 8),
                      _buildCalendar(worker!),
                      const SizedBox(height: 16),
                      _buildSummary(t, worker),
                      const SizedBox(height: 16),
                      _buildAdvances(t, worker),
                    ],
                  ),
                ),
    );
  }

  Widget _buildCalendar(AttendanceWorkerDetail worker) {
    final t = context.watch<LocaleStore>().t;
    final isHourly = worker.payUnit == PayUnit.hourly;
    final parts = _month.split('-');
    final year = int.parse(parts[0]);
    final monthNum = int.parse(parts[1]);
    final firstDow = (DateTime(year, monthNum, 1).weekday + 6) % 7;
    final daysInMonth = DateTime(year, monthNum + 1, 0).day;
    final dayCountMap = {for (final e in worker.entries) e.date.substring(0, 10): e.dayCount};
    final hoursMap = {for (final e in worker.entries) e.date.substring(0, 10): e.hours};

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(color: AppColors.ink900, borderRadius: BorderRadius.circular(12)),
      child: Column(
        children: [
          Text(
            isHourly ? t('attendance.enterHoursLabel') : t('attendance.calendarHint'),
            style: const TextStyle(color: AppColors.silver500, fontSize: 12),
          ),
          const SizedBox(height: 10),
          GridView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(crossAxisCount: 7, crossAxisSpacing: 5, mainAxisSpacing: 5),
            itemCount: firstDow + daysInMonth,
            itemBuilder: (context, i) {
              final day = i - firstDow + 1;
              if (day < 1) return const SizedBox.shrink();
              final dateStr = '$year-${monthNum.toString().padLeft(2, '0')}-${day.toString().padLeft(2, '0')}';
              final isEditing = _editingDate == dateStr;
              if (isHourly) {
                final hours = hoursMap[dateStr];
                final color = isEditing ? AppColors.gold400 : (hours != null && hours > 0 ? AppColors.green400 : AppColors.ink700);
                return InkWell(
                  borderRadius: BorderRadius.circular(8),
                  onTap: () => _onDayTap(dateStr, hours),
                  child: Container(
                    decoration: BoxDecoration(
                      color: color.withValues(alpha: 0.15),
                      border: Border.all(color: color),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    alignment: Alignment.center,
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Text('$day', style: TextStyle(color: color, fontWeight: FontWeight.w600, fontSize: 12)),
                        if (hours != null && hours > 0)
                          Text('$hours${t('attendance.hoursUnitSuffix')}', style: TextStyle(color: color, fontSize: 9)),
                      ],
                    ),
                  ),
                );
              }
              final dayCount = dayCountMap[dateStr];
              final color = isEditing ? AppColors.gold400 : _dayCountColor(dayCount);
              return InkWell(
                borderRadius: BorderRadius.circular(8),
                onTap: () => _onDayTap(dateStr, null),
                child: Container(
                  decoration: BoxDecoration(
                    color: dayCount != null || isEditing ? color.withValues(alpha: 0.15) : AppColors.ink800,
                    border: Border.all(color: color),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  alignment: Alignment.center,
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text('$day', style: TextStyle(color: dayCount != null || isEditing ? color : AppColors.silver400, fontWeight: FontWeight.w600, fontSize: 12.5)),
                      if (dayCount != null)
                        Text(_formatDayCount(dayCount), style: TextStyle(color: color, fontSize: 9)),
                    ],
                  ),
                ),
              );
            },
          ),
          if (isHourly && _editingDate != null) ...[
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: AppColors.gold500.withValues(alpha: 0.1),
                border: Border.all(color: AppColors.gold500.withValues(alpha: 0.4)),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _hoursController,
                      keyboardType: const TextInputType.numberWithOptions(decimal: true),
                      decoration: InputDecoration(labelText: t('attendance.enterHoursLabel'), isDense: true),
                    ),
                  ),
                  const SizedBox(width: 8),
                  FilledButton(onPressed: _isDayActionPending ? null : _saveHours, child: Text(t('attendance.saveButton'))),
                  TextButton(onPressed: _isDayActionPending ? null : _clearDay, child: Text(t('attendance.clearDayButton'))),
                ],
              ),
            ),
          ],
          if (!isHourly && _editingDate != null) ...[
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: AppColors.gold500.withValues(alpha: 0.1),
                border: Border.all(color: AppColors.gold500.withValues(alpha: 0.4)),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Wrap(
                spacing: 8,
                runSpacing: 8,
                crossAxisAlignment: WrapCrossAlignment.center,
                children: [
                  for (final value in attendanceDayCountOptions)
                    OutlinedButton(
                      style: OutlinedButton.styleFrom(
                        foregroundColor: _dayCountColor(value),
                        side: BorderSide(color: _dayCountColor(value)),
                      ),
                      onPressed: _isDayActionPending ? null : () => _selectDayCount(_editingDate!, value),
                      child: Text(_formatDayCount(value)),
                    ),
                  TextButton(onPressed: _isDayActionPending ? null : _clearDay, child: Text(t('attendance.clearDayButton'))),
                ],
              ),
            ),
          ],
          if (!isHourly) ...[
            const SizedBox(height: 10),
            Wrap(
              spacing: 12,
              children: [
                for (final value in attendanceDayCountOptions)
                  _Legend(color: _dayCountColor(value), label: t(_dayCountLegendKey(value))),
              ],
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildSummary(String Function(String, {Map<String, String>? vars}) t, AttendanceWorkerDetail worker) {
    final summary = worker.summary;
    final isHourly = worker.payUnit == PayUnit.hourly;
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(color: AppColors.ink900, borderRadius: BorderRadius.circular(12)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(t('attendance.summaryHeading'), style: const TextStyle(color: AppColors.silver300, fontWeight: FontWeight.w600)),
          const SizedBox(height: 10),
          Row(
            children: [
              Expanded(
                child: _StatTile(
                  value: isHourly ? '${summary.totalHours}' : '${summary.effectiveDays}',
                  label: isHourly ? t('attendance.totalHoursLabel') : t('attendance.effectiveDaysLabel'),
                ),
              ),
              Expanded(child: _StatTile(value: summary.grossEntitlement != null ? '${summary.grossEntitlement} ₺' : '—', label: t('attendance.grossEntitlementLabel'))),
              Expanded(child: _StatTile(value: summary.netEntitlement != null ? '${summary.netEntitlement} ₺' : '—', label: t('attendance.netEntitlementFinalLabel'), highlight: true)),
            ],
          ),
          const SizedBox(height: 12),
          Container(
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: AppColors.gold500.withValues(alpha: 0.08),
              border: Border.all(color: AppColors.gold500.withValues(alpha: 0.3)),
              borderRadius: BorderRadius.circular(8),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(t('attendance.disclaimerTitle'), style: const TextStyle(color: AppColors.gold400, fontWeight: FontWeight.w600, fontSize: 12.5)),
                const SizedBox(height: 4),
                Text(t('attendance.disclaimerBody'), style: const TextStyle(color: AppColors.gold400, fontSize: 11.5)),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildAdvances(String Function(String, {Map<String, String>? vars}) t, AttendanceWorkerDetail worker) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(color: AppColors.ink900, borderRadius: BorderRadius.circular(12)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(child: Text(t('attendance.advancesHeading'), style: const TextStyle(color: AppColors.silver300, fontWeight: FontWeight.w600))),
              TextButton.icon(
                onPressed: _openNewAdvance,
                icon: const Icon(Icons.add, size: 18),
                label: Text(t('attendance.addAdvanceCta')),
              ),
            ],
          ),
          if (worker.advances.isEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 8),
              child: Text(t('attendance.noAdvances'), style: const TextStyle(color: AppColors.silver500, fontSize: 13)),
            ),
          ...worker.advances.map((a) => Padding(
                padding: const EdgeInsets.symmetric(vertical: 4),
                child: Row(
                  children: [
                    Expanded(
                      child: Text(
                        '${a.amount} ₺ · ${a.date.substring(0, 10)}${a.note != null ? " · ${a.note}" : ""}',
                        style: const TextStyle(color: AppColors.silver300, fontSize: 13),
                      ),
                    ),
                    IconButton(
                      onPressed: _deletingAdvanceId == a.id ? null : () => _deleteAdvance(a.id),
                      icon: const Icon(Icons.delete_outline, color: AppColors.silver500, size: 18),
                    ),
                  ],
                ),
              )),
        ],
      ),
    );
  }
}

class _Legend extends StatelessWidget {
  final Color color;
  final String label;
  const _Legend({required this.color, required this.label});

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(width: 8, height: 8, decoration: BoxDecoration(color: color, shape: BoxShape.circle)),
        const SizedBox(width: 4),
        Text(label, style: const TextStyle(color: AppColors.silver500, fontSize: 11.5)),
      ],
    );
  }
}

class _StatTile extends StatelessWidget {
  final String value;
  final String label;
  final bool highlight;
  const _StatTile({required this.value, required this.label, this.highlight = false});

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 3),
      padding: const EdgeInsets.symmetric(vertical: 10),
      decoration: BoxDecoration(color: AppColors.ink800, borderRadius: BorderRadius.circular(8)),
      child: Column(
        children: [
          Text(value, style: TextStyle(color: highlight ? AppColors.gold400 : AppColors.silver300, fontWeight: FontWeight.w700, fontSize: 15)),
          const SizedBox(height: 2),
          Text(label, style: const TextStyle(color: AppColors.silver500, fontSize: 10.5), textAlign: TextAlign.center),
        ],
      ),
    );
  }
}
