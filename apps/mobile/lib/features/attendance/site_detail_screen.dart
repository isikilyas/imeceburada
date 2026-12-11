import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/api_client.dart';
import '../../core/auth_store.dart';
import '../../core/locale_store.dart';
import '../../models/attendance.dart';
import '../../theme/app_theme.dart';
import '../../widgets/month_switcher.dart';
import 'archived_workers_screen.dart';
import 'new_worker_screen.dart';
import 'worker_attendance_screen.dart';

class SiteDetailScreen extends StatefulWidget {
  final String siteId;
  const SiteDetailScreen({super.key, required this.siteId});

  @override
  State<SiteDetailScreen> createState() => _SiteDetailScreenState();
}

class _SiteDetailScreenState extends State<SiteDetailScreen> {
  bool _isLoading = true;
  String? _error;
  ConstructionSiteDetail? _site;
  String _month = currentMonth();
  bool _isArchivingSite = false;
  String? _archivingWorkerId;

  void _showActionError(Object err) {
    final t = context.read<LocaleStore>().t;
    final message = err is ApiException ? err.message : t('attendance.actionFailed');
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(message)));
    }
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
          .authorizedGet('/attendance/sites/${widget.siteId}', query: {'month': _month});
      setState(() => _site = ConstructionSiteDetail.fromJson(raw as Map<String, dynamic>));
    } on ApiException catch (e) {
      setState(() => _error = e.message);
    } catch (_) {
      setState(() => _error = context.read<LocaleStore>().t('attendance.connectionError'));
    } finally {
      setState(() => _isLoading = false);
    }
  }

  Future<void> _archiveSite() async {
    final t = context.read<LocaleStore>().t;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        content: Text(t('attendance.archiveSiteConfirm')),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: Text(t('attendance.cancelButton'))),
          TextButton(onPressed: () => Navigator.pop(ctx, true), child: Text(t('attendance.archiveButton'))),
        ],
      ),
    );
    if (confirmed != true || !mounted || _isArchivingSite) return;
    setState(() => _isArchivingSite = true);
    try {
      await context.read<AuthStore>().authorizedPatch('/attendance/sites/${widget.siteId}', body: {'isArchived': true});
      if (mounted) Navigator.of(context).pop();
    } catch (err) {
      _showActionError(err);
      if (mounted) setState(() => _isArchivingSite = false);
    }
  }

  Future<void> _archiveWorker(String workerId) async {
    final t = context.read<LocaleStore>().t;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        content: Text(t('attendance.archiveWorkerConfirm')),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: Text(t('attendance.cancelButton'))),
          TextButton(onPressed: () => Navigator.pop(ctx, true), child: Text(t('attendance.archiveButton'))),
        ],
      ),
    );
    if (confirmed != true || !mounted || _archivingWorkerId != null) return;
    setState(() => _archivingWorkerId = workerId);
    try {
      await context.read<AuthStore>().authorizedPatch('/attendance/workers/$workerId', body: {'isArchived': true});
      await _load();
    } catch (err) {
      _showActionError(err);
    } finally {
      if (mounted) setState(() => _archivingWorkerId = null);
    }
  }

  Future<void> _openNewWorker() async {
    final created = await Navigator.of(context).push<bool>(
      MaterialPageRoute(builder: (_) => NewWorkerScreen(siteId: widget.siteId)),
    );
    if (created == true) _load();
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    final site = _site;
    final siteTotal = site?.workers.fold<int>(0, (sum, w) => sum + (w.summary.netEntitlement ?? 0)) ?? 0;
    final hasAnyWage = site?.workers.any((w) => w.summary.netEntitlement != null) ?? false;

    return Scaffold(
      appBar: AppBar(
        title: Text(site?.name ?? ''),
        actions: [
          TextButton(
            onPressed: () async {
              await Navigator.of(context).push(MaterialPageRoute(builder: (_) => ArchivedWorkersScreen(siteId: widget.siteId)));
              _load();
            },
            child: Text(t('attendance.archiveLink')),
          ),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _openNewWorker,
        backgroundColor: AppColors.gold500,
        foregroundColor: AppColors.ink950,
        icon: const Icon(Icons.person_add_alt),
        label: Text(t('attendance.addWorkerCta')),
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(child: Text(_error!, style: const TextStyle(color: AppColors.red400)))
              : RefreshIndicator(
                  onRefresh: _load,
                  child: ListView(
                    padding: const EdgeInsets.fromLTRB(16, 16, 16, 96),
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              '${site!.city}${site.district != null ? " / ${site.district}" : ""}',
                              style: const TextStyle(color: AppColors.silver500),
                            ),
                          ),
                          TextButton(onPressed: _isArchivingSite ? null : _archiveSite, child: Text(t('attendance.archiveButton'))),
                        ],
                      ),
                      const SizedBox(height: 12),
                      Container(
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: AppColors.ink900,
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Row(
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(t('attendance.siteTotalHeading'), style: const TextStyle(color: AppColors.silver500, fontSize: 12.5)),
                                  const SizedBox(height: 4),
                                  Text(
                                    hasAnyWage ? '$siteTotal ₺' : t('attendance.wageNotSetBadge'),
                                    style: const TextStyle(color: AppColors.gold400, fontSize: 18, fontWeight: FontWeight.w700),
                                  ),
                                ],
                              ),
                            ),
                            MonthSwitcher(month: _month, onChanged: (m) => setState(() { _month = m; _load(); })),
                          ],
                        ),
                      ),
                      const SizedBox(height: 16),
                      if (site.workers.isEmpty)
                        Padding(
                          padding: const EdgeInsets.all(16),
                          child: Text(t('attendance.noWorkers'), style: const TextStyle(color: AppColors.silver500)),
                        ),
                      ...site.workers.map((worker) => Container(
                            margin: const EdgeInsets.only(bottom: 10),
                            padding: const EdgeInsets.all(14),
                            decoration: BoxDecoration(
                              color: AppColors.ink900,
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    Expanded(
                                      child: Column(
                                        crossAxisAlignment: CrossAxisAlignment.start,
                                        children: [
                                          Text(worker.fullName, style: const TextStyle(color: AppColors.silver300, fontWeight: FontWeight.w600)),
                                          if (worker.tradeCategory != null)
                                            Text(worker.tradeCategory!, style: const TextStyle(color: AppColors.silver500, fontSize: 12.5)),
                                        ],
                                      ),
                                    ),
                                    IconButton(
                                      onPressed: _archivingWorkerId == worker.id ? null : () => _archiveWorker(worker.id),
                                      icon: const Icon(Icons.archive_outlined, color: AppColors.silver500, size: 20),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 8),
                                Wrap(
                                  spacing: 8,
                                  runSpacing: 6,
                                  children: worker.payUnit == PayUnit.hourly
                                      ? [_Badge(text: '${t('attendance.totalHoursLabel')}: ${worker.summary.totalHours}')]
                                      : [
                                          _Badge(text: '${t('attendance.effectiveDaysLabel')}: ${worker.summary.effectiveDays}'),
                                          _Badge(text: '${t('attendance.workedDaysLabel')}: ${worker.summary.workedDays}'),
                                          _Badge(text: '${t('attendance.absentDaysLabel')}: ${worker.summary.absentDays}'),
                                        ],
                                ),
                                const SizedBox(height: 10),
                                Row(
                                  children: [
                                    Text(
                                      worker.summary.netEntitlement != null
                                          ? '${worker.summary.netEntitlement} ₺'
                                          : t('attendance.wageNotSetBadge'),
                                      style: const TextStyle(color: AppColors.gold400, fontWeight: FontWeight.w700),
                                    ),
                                    const Spacer(),
                                    FilledButton.tonal(
                                      onPressed: () async {
                                        await Navigator.of(context).push(
                                          MaterialPageRoute(builder: (_) => WorkerAttendanceScreen(workerId: worker.id, workerName: worker.fullName)),
                                        );
                                        _load();
                                      },
                                      child: const Icon(Icons.calendar_month, size: 18),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          )),
                    ],
                  ),
                ),
    );
  }
}

class _Badge extends StatelessWidget {
  final String text;
  const _Badge({required this.text});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(color: AppColors.ink800, borderRadius: BorderRadius.circular(999)),
      child: Text(text, style: const TextStyle(color: AppColors.silver400, fontSize: 11.5)),
    );
  }
}
