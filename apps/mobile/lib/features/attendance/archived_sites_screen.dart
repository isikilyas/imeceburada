import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/api_client.dart';
import '../../core/auth_store.dart';
import '../../core/locale_store.dart';
import '../../models/attendance.dart';
import '../../theme/app_theme.dart';

/// Arşivlenen şantiyeler — geri yüklenebilir ya da kalıcı olarak silinebilir.
class ArchivedSitesScreen extends StatefulWidget {
  const ArchivedSitesScreen({super.key});

  @override
  State<ArchivedSitesScreen> createState() => _ArchivedSitesScreenState();
}

class _ArchivedSitesScreenState extends State<ArchivedSitesScreen> {
  bool _isLoading = true;
  String? _error;
  List<ConstructionSite> _sites = [];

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
      final raw = await context.read<AuthStore>().authorizedGet('/attendance/sites', query: {'archived': 'true'});
      final list = (raw as List).map((e) => ConstructionSite.fromJson(e as Map<String, dynamic>)).toList();
      setState(() => _sites = list);
    } on ApiException catch (e) {
      setState(() => _error = e.message);
    } catch (_) {
      setState(() => _error = context.read<LocaleStore>().t('attendance.connectionError'));
    } finally {
      setState(() => _isLoading = false);
    }
  }

  Future<void> _restore(String siteId) async {
    await context.read<AuthStore>().authorizedPatch('/attendance/sites/$siteId', body: {'isArchived': false});
    _load();
  }

  Future<void> _delete(String siteId) async {
    final t = context.read<LocaleStore>().t;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        content: Text(t('attendance.deleteSiteConfirm')),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: Text(t('attendance.cancelButton'))),
          TextButton(onPressed: () => Navigator.pop(ctx, true), child: Text(t('attendance.deleteButton'))),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;
    await context.read<AuthStore>().authorizedDelete('/attendance/sites/$siteId');
    _load();
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    return Scaffold(
      appBar: AppBar(title: Text(t('attendance.archivedSitesHeading'))),
      body: RefreshIndicator(
        onRefresh: _load,
        child: _isLoading
            ? const Center(child: CircularProgressIndicator())
            : _error != null
                ? Center(child: Text(_error!, style: const TextStyle(color: AppColors.red400)))
                : _sites.isEmpty
                    ? Center(
                        child: Padding(
                          padding: const EdgeInsets.all(24),
                          child: Text(t('attendance.noArchivedSites'), style: const TextStyle(color: AppColors.silver500)),
                        ),
                      )
                    : ListView.separated(
                        padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
                        itemCount: _sites.length,
                        separatorBuilder: (_, __) => const SizedBox(height: 10),
                        itemBuilder: (context, i) {
                          final site = _sites[i];
                          return Container(
                            padding: const EdgeInsets.all(14),
                            decoration: BoxDecoration(color: AppColors.ink900, borderRadius: BorderRadius.circular(12)),
                            child: Row(
                              children: [
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text(site.name, style: const TextStyle(color: AppColors.silver300, fontWeight: FontWeight.w600)),
                                      const SizedBox(height: 2),
                                      Text(
                                        '${site.city}${site.district != null ? " / ${site.district}" : ""}',
                                        style: const TextStyle(color: AppColors.silver500, fontSize: 12.5),
                                      ),
                                    ],
                                  ),
                                ),
                                TextButton(onPressed: () => _restore(site.id), child: Text(t('attendance.restoreButton'))),
                                TextButton(
                                  onPressed: () => _delete(site.id),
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
