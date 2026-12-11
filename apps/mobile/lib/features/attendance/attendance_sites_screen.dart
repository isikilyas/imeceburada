import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/api_client.dart';
import '../../core/auth_store.dart';
import '../../core/locale_store.dart';
import '../../models/attendance.dart';
import '../../theme/app_theme.dart';
import 'archived_sites_screen.dart';
import 'new_site_screen.dart';
import 'site_detail_screen.dart';

/// Puantaj Defteri'nin giriş ekranı — kullanıcının kendi şantiyelerinin
/// listesi. Sadece COMPANY/SUBCONTRACTOR rollerinde alt sekme olarak gösterilir.
class AttendanceSitesScreen extends StatefulWidget {
  const AttendanceSitesScreen({super.key});

  @override
  State<AttendanceSitesScreen> createState() => _AttendanceSitesScreenState();
}

class _AttendanceSitesScreenState extends State<AttendanceSitesScreen> {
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
      final raw = await context.read<AuthStore>().authorizedGet('/attendance/sites');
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

  Future<void> _openNewSite() async {
    final created = await Navigator.of(context).push<bool>(
      MaterialPageRoute(builder: (_) => const NewSiteScreen()),
    );
    if (created == true) _load();
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    return Scaffold(
      appBar: AppBar(
        title: Text(t('attendance.sitesScreenTitle')),
        actions: [
          TextButton(
            onPressed: () async {
              await Navigator.of(context).push(MaterialPageRoute(builder: (_) => const ArchivedSitesScreen()));
              _load();
            },
            child: Text(t('attendance.archiveLink')),
          ),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _openNewSite,
        backgroundColor: AppColors.gold500,
        foregroundColor: AppColors.ink950,
        icon: const Icon(Icons.add),
        label: Text(t('attendance.newSiteCta')),
      ),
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
                          child: Text(t('attendance.noSites'), style: const TextStyle(color: AppColors.silver500)),
                        ),
                      )
                    : ListView.separated(
                        padding: const EdgeInsets.fromLTRB(16, 16, 16, 96),
                        itemCount: _sites.length,
                        separatorBuilder: (_, __) => const SizedBox(height: 10),
                        itemBuilder: (context, i) {
                          final site = _sites[i];
                          return Material(
                            color: AppColors.ink900,
                            borderRadius: BorderRadius.circular(12),
                            child: InkWell(
                              borderRadius: BorderRadius.circular(12),
                              onTap: () async {
                                await Navigator.of(context).push(
                                  MaterialPageRoute(builder: (_) => SiteDetailScreen(siteId: site.id)),
                                );
                                _load();
                              },
                              child: Padding(
                                padding: const EdgeInsets.all(14),
                                child: Row(
                                  children: [
                                    Container(
                                      width: 40,
                                      height: 40,
                                      decoration: BoxDecoration(
                                        color: AppColors.gold500.withValues(alpha: 0.1),
                                        borderRadius: BorderRadius.circular(10),
                                      ),
                                      child: const Icon(Icons.fact_check_outlined, color: AppColors.gold400),
                                    ),
                                    const SizedBox(width: 12),
                                    Expanded(
                                      child: Column(
                                        crossAxisAlignment: CrossAxisAlignment.start,
                                        children: [
                                          Text(site.name, style: const TextStyle(color: AppColors.silver300, fontWeight: FontWeight.w600)),
                                          const SizedBox(height: 2),
                                          Text(
                                            '${site.city}${site.district != null ? " / ${site.district}" : ""} · ${t('attendance.workersCountLabel', vars: {
                                              'count': '${site.workerCount}'
                                            })}',
                                            style: const TextStyle(color: AppColors.silver500, fontSize: 12.5),
                                          ),
                                        ],
                                      ),
                                    ),
                                    const Icon(Icons.chevron_right, color: AppColors.silver500),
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
