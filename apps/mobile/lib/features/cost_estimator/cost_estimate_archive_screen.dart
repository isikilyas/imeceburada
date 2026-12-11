import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/api_client.dart';
import '../../core/auth_store.dart';
import '../../core/locale_store.dart';
import '../../theme/app_theme.dart';
import 'cost_estimator_screen.dart';

String _formatDate(DateTime date) =>
    '${date.day.toString().padLeft(2, '0')}.${date.month.toString().padLeft(2, '0')}.${date.year}';

String _formatTl(dynamic value) {
  final n = (value as num?)?.round() ?? 0;
  final s = n.toString();
  final buffer = StringBuffer();
  for (int i = 0; i < s.length; i++) {
    if (i > 0 && (s.length - i) % 3 == 0) buffer.write('.');
    buffer.write(s[i]);
  }
  return buffer.toString();
}

class _CostEstimateRecord {
  final String id;
  final String projectName;
  final Map<String, dynamic> result;
  final DateTime createdAt;

  const _CostEstimateRecord({required this.id, required this.projectName, required this.result, required this.createdAt});

  factory _CostEstimateRecord.fromJson(Map<String, dynamic> json) => _CostEstimateRecord(
        id: json['id'] as String,
        projectName: json['projectName'] as String,
        result: json['result'] as Map<String, dynamic>,
        createdAt: DateTime.parse(json['createdAt'] as String),
      );
}

/// Maliyet Hesabı'nda "Arşivle" ile kaydedilen hesaplar — kalıcı olarak
/// silinebilir ya da dokunulduğunda tekrar formda açılabilir.
class CostEstimateArchiveScreen extends StatefulWidget {
  const CostEstimateArchiveScreen({super.key});

  @override
  State<CostEstimateArchiveScreen> createState() => _CostEstimateArchiveScreenState();
}

class _CostEstimateArchiveScreenState extends State<CostEstimateArchiveScreen> {
  bool _isLoading = true;
  String? _error;
  List<_CostEstimateRecord> _estimates = [];
  String? _deletingId;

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
      final raw = await context.read<AuthStore>().authorizedGet('/cost-estimator/estimates');
      final list = (raw as List).map((e) => _CostEstimateRecord.fromJson(e as Map<String, dynamic>)).toList();
      setState(() => _estimates = list);
    } on ApiException catch (e) {
      setState(() => _error = e.message);
    } catch (_) {
      setState(() => _error = context.read<LocaleStore>().t('attendance.connectionError'));
    } finally {
      setState(() => _isLoading = false);
    }
  }

  Future<void> _delete(String id) async {
    final t = context.read<LocaleStore>().t;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        content: Text(t('costEstimator.deleteEstimateConfirm')),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: Text(t('attendance.cancelButton'))),
          TextButton(onPressed: () => Navigator.pop(ctx, true), child: Text(t('costEstimator.deleteButton'))),
        ],
      ),
    );
    if (confirmed != true || !mounted || _deletingId != null) return;
    setState(() => _deletingId = id);
    try {
      await context.read<AuthStore>().authorizedDelete('/cost-estimator/estimates/$id');
      await _load();
    } catch (err) {
      final message = err is ApiException ? err.message : t('costEstimator.saveFailed');
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(message)));
    } finally {
      if (mounted) setState(() => _deletingId = null);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    return Scaffold(
      appBar: AppBar(title: Text(t('costEstimator.archivedHeading'))),
      body: RefreshIndicator(
        onRefresh: _load,
        child: _isLoading
            ? const Center(child: CircularProgressIndicator())
            : _error != null
                ? Center(child: Text(_error!, style: const TextStyle(color: AppColors.red400)))
                : _estimates.isEmpty
                    ? Center(
                        child: Padding(
                          padding: const EdgeInsets.all(24),
                          child: Text(t('costEstimator.noArchivedEstimates'), style: const TextStyle(color: AppColors.silver500)),
                        ),
                      )
                    : ListView.separated(
                        padding: const EdgeInsets.all(16),
                        itemCount: _estimates.length,
                        separatorBuilder: (_, __) => const SizedBox(height: 10),
                        itemBuilder: (context, i) {
                          final estimate = _estimates[i];
                          return Material(
                            color: AppColors.ink900,
                            borderRadius: BorderRadius.circular(12),
                            child: InkWell(
                              borderRadius: BorderRadius.circular(12),
                              onTap: () async {
                                await Navigator.of(context).push(
                                  MaterialPageRoute(builder: (_) => CostEstimatorScreen(estimateId: estimate.id)),
                                );
                                _load();
                              },
                              child: Padding(
                                padding: const EdgeInsets.all(14),
                                child: Row(
                                  children: [
                                    Expanded(
                                      child: Column(
                                        crossAxisAlignment: CrossAxisAlignment.start,
                                        children: [
                                          Text(estimate.projectName,
                                              style: const TextStyle(color: AppColors.silver300, fontWeight: FontWeight.w600)),
                                          const SizedBox(height: 2),
                                          Text(
                                            '${_formatDate(estimate.createdAt)} · ${_formatTl(estimate.result['totalCostMin'])} – ${_formatTl(estimate.result['totalCostMax'])} ₺',
                                            style: const TextStyle(color: AppColors.silver500, fontSize: 12.5),
                                          ),
                                        ],
                                      ),
                                    ),
                                    IconButton(
                                      onPressed: _deletingId == estimate.id ? null : () => _delete(estimate.id),
                                      icon: const Icon(Icons.delete_outline, color: AppColors.silver500, size: 20),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          );
                        },
                      ),
      ),
    );
  }
}
