import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/api_client.dart';
import '../../core/auth_store.dart';
import '../../core/locale_store.dart';
import '../../theme/app_theme.dart';

class _ArchivedWorker {
  final String id;
  final String fullName;
  final String? tradeCategory;

  const _ArchivedWorker({required this.id, required this.fullName, this.tradeCategory});

  factory _ArchivedWorker.fromJson(Map<String, dynamic> json) => _ArchivedWorker(
        id: json['id'] as String,
        fullName: json['fullName'] as String,
        tradeCategory: json['tradeCategory'] as String?,
      );
}

/// Bir şantiyede arşivlenen çalışan/ekipler — geri yüklenebilir ya da kalıcı
/// olarak silinebilir.
class ArchivedWorkersScreen extends StatefulWidget {
  final String siteId;
  const ArchivedWorkersScreen({super.key, required this.siteId});

  @override
  State<ArchivedWorkersScreen> createState() => _ArchivedWorkersScreenState();
}

class _ArchivedWorkersScreenState extends State<ArchivedWorkersScreen> {
  bool _isLoading = true;
  String? _error;
  List<_ArchivedWorker> _workers = [];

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
          .authorizedGet('/attendance/sites/${widget.siteId}/workers', query: {'archived': 'true'});
      final list = (raw as List).map((e) => _ArchivedWorker.fromJson(e as Map<String, dynamic>)).toList();
      setState(() => _workers = list);
    } on ApiException catch (e) {
      setState(() => _error = e.message);
    } catch (_) {
      setState(() => _error = context.read<LocaleStore>().t('attendance.connectionError'));
    } finally {
      setState(() => _isLoading = false);
    }
  }

  Future<void> _restore(String workerId) async {
    await context.read<AuthStore>().authorizedPatch('/attendance/workers/$workerId', body: {'isArchived': false});
    _load();
  }

  Future<void> _delete(String workerId) async {
    final t = context.read<LocaleStore>().t;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        content: Text(t('attendance.deleteWorkerConfirm')),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: Text(t('attendance.cancelButton'))),
          TextButton(onPressed: () => Navigator.pop(ctx, true), child: Text(t('attendance.deleteButton'))),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;
    await context.read<AuthStore>().authorizedDelete('/attendance/workers/$workerId');
    _load();
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    return Scaffold(
      appBar: AppBar(title: Text(t('attendance.archivedWorkersHeading'))),
      body: RefreshIndicator(
        onRefresh: _load,
        child: _isLoading
            ? const Center(child: CircularProgressIndicator())
            : _error != null
                ? Center(child: Text(_error!, style: const TextStyle(color: AppColors.red400)))
                : _workers.isEmpty
                    ? Center(
                        child: Padding(
                          padding: const EdgeInsets.all(24),
                          child: Text(t('attendance.noArchivedWorkers'), style: const TextStyle(color: AppColors.silver500)),
                        ),
                      )
                    : ListView.separated(
                        padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
                        itemCount: _workers.length,
                        separatorBuilder: (_, __) => const SizedBox(height: 10),
                        itemBuilder: (context, i) {
                          final worker = _workers[i];
                          return Container(
                            padding: const EdgeInsets.all(14),
                            decoration: BoxDecoration(color: AppColors.ink900, borderRadius: BorderRadius.circular(12)),
                            child: Row(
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
                                TextButton(onPressed: () => _restore(worker.id), child: Text(t('attendance.restoreButton'))),
                                TextButton(
                                  onPressed: () => _delete(worker.id),
                                  child: Text(t('attendance.deleteButton'), style: const TextStyle(color: AppColors.red400)),
                                ),
                              ],
                            ),
                          );
                        },
                      ),
      ),
    );
  }
}
