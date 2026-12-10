import 'dart:async';
import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:provider/provider.dart';
import '../../core/api_client.dart';
import '../../core/auth_store.dart';
import '../../core/constants.dart';
import '../../core/locale_store.dart';
import '../../theme/app_theme.dart';
import '../../widgets/fade_in_up.dart';
import '../../widgets/language_switcher.dart';
import '../auth/register_screen.dart';
import '../candidates/candidate_directory_screen.dart';
import '../cost_estimator/cost_estimator_screen.dart';
import '../equipment/equipment_list_screen.dart';
import '../jobs/company_jobs_screen.dart';
import '../jobs/my_applications_screen.dart';
import '../material_listings/material_listings_screen.dart';
import '../profile/candidate_profile_screen.dart';
import '../material_listings/supplier_dashboard_screen.dart';
import '../site_radar/new_site_request_screen.dart';
import '../subcontractors/subcontractor_dashboard_screen.dart';
import '../subcontractors/subcontractor_directory_screen.dart';
import '../weather/weather_screen.dart';

class _HomeCard {
  final IconData icon;
  final String titleKey;
  final String descKey;
  final VoidCallback onTap;
  const _HomeCard({required this.icon, required this.titleKey, required this.descKey, required this.onTap});
}

class _SearchOption {
  final IconData icon;
  final String labelKey;
  final VoidCallback onTap;
  const _SearchOption({required this.icon, required this.labelKey, required this.onTap});
}

/// Uygulamanın karşılama/ana ekranı — alt sekmelerdeki Piyasa/İlanlar/Radar'a
/// ek olarak, sekme çubuğunda yer almayan dizin ve hava durumu ekranlarına da
/// buradan tek dokunuşla ulaşılır.
class HomeScreen extends StatelessWidget {
  final void Function(int tabIndex) onNavigateTab;

  const HomeScreen({super.key, required this.onNavigateTab});

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    final authUser = context.watch<AuthStore>().user;
    final showAttendanceHighlight =
        authUser?.role == 'COMPANY' || authUser?.role == 'SUBCONTRACTOR' || authUser?.role == 'CANDIDATE';

    // Bu beş hedef (iş ilanları/eleman/taşeron/ekipman/malzeme) aşağıdaki
    // arama çubuğunda zaten var — kart grid'inde tekrar etmesin diye burada
    // sadece aramada OLMAYAN hedefler kart olarak listeleniyor.
    final cards = <_HomeCard>[
      _HomeCard(
        icon: Icons.map_outlined,
        titleKey: 'home.siteRadarTitle',
        descKey: 'home.siteRadarDesc',
        onTap: () => onNavigateTab(3),
      ),
      _HomeCard(
        icon: Icons.show_chart,
        titleKey: 'home.marketIndexTitle',
        descKey: 'home.marketIndexDesc',
        onTap: () => onNavigateTab(1),
      ),
      _HomeCard(
        icon: Icons.wb_sunny_outlined,
        titleKey: 'home.weatherTitle',
        descKey: 'home.weatherDesc',
        onTap: () => Navigator.of(context).push(
          MaterialPageRoute(builder: (_) => const WeatherScreen()),
        ),
      ),
      if (authUser?.role == 'COMPANY')
        _HomeCard(
          icon: Icons.calculate_outlined,
          titleKey: 'costEstimator.title',
          descKey: 'home.costEstimatorDesc',
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => const CostEstimatorScreen()),
          ),
        ),
    ];

    final VoidCallback createListingTap = switch (authUser?.role) {
      'COMPANY' => () => Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => const CompanyJobsScreen()),
          ),
      'SUPPLIER' => () => Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => const SupplierDashboardScreen()),
          ),
      'SUBCONTRACTOR' => () => Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => const SubcontractorDashboardScreen()),
          ),
      'CANDIDATE' => () => Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => const MyApplicationsScreen()),
          ),
      _ => () => Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => const RegisterScreen()),
          ),
    };

    final searchOptions = <_SearchOption>[
      _SearchOption(
        icon: Icons.edit_note,
        labelKey: authUser?.role == 'CANDIDATE' ? 'jobs.applications.title' : 'home.searchOptionCreateListing',
        onTap: createListingTap,
      ),
      // Puantaj Defteri hem ekip çalıştıran rollerde (COMPANY/SUBCONTRACTOR) hem de
      // kendi çalıştığı günleri/saatleri tutmak isteyen bireysel kullanıcılarda
      // (CANDIDATE) anlamlı — web'deki role-quick-access ile aynı görünürlük kuralı,
      // alt menüye gömülmeden en öne çıkan kısayollardan biri olarak gösterilir.
      if (showAttendanceHighlight)
        _SearchOption(
          icon: Icons.fact_check_outlined,
          labelKey: 'nav.attendance',
          onTap: () => onNavigateTab(5),
        ),
      if (authUser?.role == 'CANDIDATE')
        _SearchOption(
          icon: Icons.campaign_outlined,
          labelKey: 'home.searchOptionPostCandidateAd',
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => const CandidateProfileScreen()),
          ),
        ),
      // "İlanlara göz at" sadece iş arayan rollere (aday/taşeron) mantıklı —
      // firma/tedarikçi hesapları ilan verir, başvurmaz. "Eleman/Taşeron
      // Arıyorum" ise sadece firma hesapları için geçerli (bu iki dizin
      // sayfası zaten başka rollere "sadece firma hesapları içindir" notu
      // gösteriyor — bkz. candidate_directory_screen.dart/subcontractor_directory_screen.dart).
      if (authUser?.role == 'CANDIDATE' || authUser?.role == 'SUBCONTRACTOR')
        _SearchOption(
          icon: Icons.work_outline,
          labelKey: authUser?.role == 'CANDIDATE' ? 'home.searchOptionJobs' : 'home.searchOptionJobsBrowse',
          onTap: () => onNavigateTab(2),
        ),
      if (authUser?.role == 'COMPANY') ...[
        _SearchOption(
          icon: Icons.engineering_outlined,
          labelKey: 'home.searchOptionCandidates',
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => const CandidateDirectoryScreen()),
          ),
        ),
        _SearchOption(
          icon: Icons.apartment_outlined,
          labelKey: 'home.searchOptionSubcontractors',
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => const SubcontractorDirectoryScreen()),
          ),
        ),
      ],
      _SearchOption(
        icon: Icons.construction_outlined,
        labelKey: 'home.searchOptionEquipment',
        onTap: () => Navigator.of(context).push(
          MaterialPageRoute(builder: (_) => const EquipmentListScreen()),
        ),
      ),
      _SearchOption(
        icon: Icons.inventory_2_outlined,
        labelKey: 'home.searchOptionMaterials',
        onTap: () => Navigator.of(context).push(
          MaterialPageRoute(builder: (_) => const MaterialListingsScreen()),
        ),
      ),
      _SearchOption(
        icon: Icons.bolt_outlined,
        labelKey: 'home.searchOptionPostSiteRequest',
        onTap: () => Navigator.of(context).push(
          MaterialPageRoute(builder: (_) => const NewSiteRequestScreen()),
        ),
      ),
    ];

    return Scaffold(
      body: SafeArea(
        child: CustomScrollView(
          slivers: [
            SliverToBoxAdapter(
              child: FadeInUp(child: _HeroHeader(tagline: t('home.tagline'))),
            ),
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(20, 24, 20, 32),
              sliver: SliverList(
                delegate: SliverChildListDelegate([
                  FadeInUp(
                    delay: const Duration(milliseconds: 80),
                    child: Text(
                      t('home.sectionHeading'),
                      style: const TextStyle(
                        color: AppColors.silver300,
                        fontSize: 18,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                  const SizedBox(height: 10),
                  FadeInUp(
                    delay: const Duration(milliseconds: 100),
                    child: _QuickSearchBar(
                      placeholder: t('home.searchBarPlaceholder'),
                      onTap: () => _showQuickSearchSheet(context, t, searchOptions),
                    ),
                  ),
                  if (showAttendanceHighlight) ...[
                    const SizedBox(height: 14),
                    FadeInUp(
                      delay: const Duration(milliseconds: 110),
                      child: _AttendanceHighlightCard(
                        title: t('nav.attendance'),
                        subtitle: t('attendance.homeHighlightSubtitle'),
                        badge: t('attendance.homeHighlightBadge'),
                        onTap: () => onNavigateTab(5),
                      ),
                    ),
                  ],
                  const SizedBox(height: 14),
                  GridView.count(
                    crossAxisCount: 2,
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    mainAxisSpacing: 12,
                    crossAxisSpacing: 12,
                    childAspectRatio: 0.98,
                    children: [
                      for (final entry in cards.asMap().entries)
                        FadeInUp(
                          delay: Duration(milliseconds: 120 + entry.key * 60),
                          child: _HomeCategoryCard(
                            icon: entry.value.icon,
                            title: t(entry.value.titleKey),
                            description: t(entry.value.descKey),
                            onTap: entry.value.onTap,
                          ),
                        ),
                    ],
                  ),
                  const SizedBox(height: 20),
                  const FadeInUp(delay: Duration(milliseconds: 180), child: _WeatherHomeWidget()),
                  const SizedBox(height: 14),
                  FadeInUp(
                    delay: const Duration(milliseconds: 220),
                    child: _WageSummaryHomeWidget(onNavigateTab: onNavigateTab),
                  ),
                  const SizedBox(height: 28),
                  FadeInUp(delay: const Duration(milliseconds: 260), child: _PlatformStats(onNavigateTab: onNavigateTab)),
                  const SizedBox(height: 32),
                  const FadeInUp(delay: Duration(milliseconds: 320), child: _HowItWorks()),
                  const SizedBox(height: 32),
                  const FadeInUp(delay: Duration(milliseconds: 360), child: _TrustStrip()),
                  if (authUser == null) ...[
                    const SizedBox(height: 32),
                    const FadeInUp(delay: Duration(milliseconds: 400), child: _GuestCta()),
                  ],
                ]),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

void _showQuickSearchSheet(
  BuildContext context,
  String Function(String) t,
  List<_SearchOption> options,
) {
  showModalBottomSheet(
    context: context,
    backgroundColor: AppColors.ink900,
    shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
    builder: (sheetContext) => SafeArea(
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 40,
              height: 4,
              margin: const EdgeInsets.only(bottom: 8),
              decoration: BoxDecoration(color: AppColors.ink700, borderRadius: BorderRadius.circular(2)),
            ),
            for (final opt in options)
              ListTile(
                leading: Icon(opt.icon, color: AppColors.gold400),
                title: Text(
                  t(opt.labelKey),
                  style: const TextStyle(color: AppColors.silver300, fontWeight: FontWeight.w600, fontSize: 15),
                ),
                onTap: () {
                  Navigator.of(sheetContext).pop();
                  opt.onTap();
                },
              ),
          ],
        ),
      ),
    ),
  );
}

/// Puantaj özelliğinin ana ekranda ilk bakışta fark edilmesi için bilerek
/// diğer kartlardan ayrı (yeşil vurgu + "Yeni" rozeti) tasarlanmış, tam
/// genişlikte bir öne çıkan kart — grid'deki gri kartların arasında kaybolmasın.
class _AttendanceHighlightCard extends StatelessWidget {
  final String title;
  final String subtitle;
  final String badge;
  final VoidCallback onTap;

  const _AttendanceHighlightCard({
    required this.title,
    required this.subtitle,
    required this.badge,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(16),
            color: AppColors.green400.withValues(alpha: 0.12),
            border: Border.all(color: AppColors.green400.withValues(alpha: 0.55), width: 1.5),
          ),
          child: Row(
            children: [
              Container(
                width: 46,
                height: 46,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: AppColors.green400.withValues(alpha: 0.22),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Icon(Icons.fact_check_outlined, color: AppColors.green400, size: 24),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Text(
                          title,
                          style: const TextStyle(
                            color: AppColors.green400,
                            fontSize: 16.5,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        const SizedBox(width: 8),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                          decoration: BoxDecoration(
                            color: AppColors.green400,
                            borderRadius: BorderRadius.circular(6),
                          ),
                          child: Text(
                            badge.toUpperCase(),
                            style: const TextStyle(
                              color: AppColors.ink950,
                              fontSize: 10,
                              fontWeight: FontWeight.w800,
                              letterSpacing: 0.3,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 3),
                    Text(
                      subtitle,
                      style: const TextStyle(color: AppColors.silver400, fontSize: 12.5),
                    ),
                  ],
                ),
              ),
              const Icon(Icons.chevron_right, color: AppColors.green400),
            ],
          ),
        ),
      ),
    );
  }
}

class _QuickSearchBar extends StatelessWidget {
  final String placeholder;
  final VoidCallback onTap;

  const _QuickSearchBar({required this.placeholder, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.ink900,
      borderRadius: BorderRadius.circular(14),
      child: InkWell(
        borderRadius: BorderRadius.circular(14),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: AppColors.ink700),
          ),
          child: Row(
            children: [
              const Icon(Icons.search, color: AppColors.gold400, size: 20),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  placeholder,
                  style: const TextStyle(color: AppColors.silver500, fontSize: 14),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _HeroHeader extends StatelessWidget {
  final String tagline;
  const _HeroHeader({required this.tagline});

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(24, 32, 24, 36),
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [AppColors.ink900, AppColors.ink950],
        ),
      ),
      child: Stack(
        alignment: Alignment.topCenter,
        children: [
          const Positioned(
            top: 0,
            right: 0,
            child: SafeArea(bottom: false, child: LanguageFlagButton()),
          ),
          Column(
            children: [
              ClipRRect(
                borderRadius: BorderRadius.circular(14),
                child: Image.asset('assets/logo.png', height: 80, fit: BoxFit.contain),
              ),
              const SizedBox(height: 10),
              Container(
                width: 44,
                height: 3,
                decoration: BoxDecoration(
                  color: AppColors.gold500,
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
              const SizedBox(height: 18),
              Text(
                tagline,
                textAlign: TextAlign.center,
                style: const TextStyle(color: AppColors.silver500, fontSize: 13.5, height: 1.5),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _HomeCategoryCard extends StatelessWidget {
  final IconData icon;
  final String title;
  final String description;
  final VoidCallback onTap;

  const _HomeCategoryCard({
    required this.icon,
    required this.title,
    required this.description,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.ink900,
      borderRadius: BorderRadius.circular(14),
      child: InkWell(
        borderRadius: BorderRadius.circular(14),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: AppColors.ink700),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 40,
                height: 40,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: AppColors.gold500.withValues(alpha: 0.1),
                  shape: BoxShape.circle,
                  border: Border.all(color: AppColors.gold500.withValues(alpha: 0.25)),
                ),
                child: Icon(icon, color: AppColors.gold400, size: 20),
              ),
              const SizedBox(height: 12),
              Text(
                title,
                style: const TextStyle(color: AppColors.silver300, fontWeight: FontWeight.w700, fontSize: 14.5),
              ),
              const SizedBox(height: 4),
              Expanded(
                child: Text(
                  description,
                  maxLines: 3,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(color: AppColors.silver500, fontSize: 12, height: 1.35),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Ana sayfada web'deki "Platformda Şu An" paneliyle eşleşen canlı sayaçlar.
class _PlatformStats extends StatefulWidget {
  final void Function(int tabIndex) onNavigateTab;

  const _PlatformStats({required this.onNavigateTab});

  @override
  State<_PlatformStats> createState() => _PlatformStatsState();
}

class _PlatformStatsState extends State<_PlatformStats> {
  final _api = ApiClient();
  late Future<List<int>> _future;
  Timer? _refreshTimer;

  @override
  void initState() {
    super.initState();
    _future = _loadTotals();
    // "Platformda Şu An" canlı olmayı iddia ediyor — ekran açık kalsa bile periyodik yenilensin.
    _refreshTimer = Timer.periodic(const Duration(seconds: 60), (_) {
      if (mounted) setState(() => _future = _loadTotals());
    });
  }

  @override
  void dispose() {
    _refreshTimer?.cancel();
    super.dispose();
  }

  Future<List<int>> _loadTotals() async {
    try {
      final results = await Future.wait([
        _api.get('/jobs', query: {'pageSize': '1'}),
        _api.get('/equipment', query: {'pageSize': '1'}),
        _api.get('/material-listings', query: {'pageSize': '1'}),
      ]);
      return results.map((r) => ((r as Map)['total'] as num?)?.toInt() ?? 0).toList();
    } catch (_) {
      return const [0, 0, 0];
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    return FutureBuilder<List<int>>(
      future: _future,
      builder: (context, snapshot) {
        final totals = snapshot.data ?? const [0, 0, 0];
        return Container(
          padding: const EdgeInsets.symmetric(vertical: 20, horizontal: 8),
          decoration: BoxDecoration(
            color: AppColors.ink900.withValues(alpha: 0.6),
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: AppColors.ink700),
          ),
          child: Column(
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Container(
                    width: 7,
                    height: 7,
                    decoration: const BoxDecoration(color: Color(0xFF34D399), shape: BoxShape.circle),
                  ),
                  const SizedBox(width: 8),
                  Text(
                    t('home.statsHeading'),
                    style: const TextStyle(
                      color: AppColors.silver500,
                      fontSize: 11,
                      fontWeight: FontWeight.w600,
                      letterSpacing: 0.6,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              GridView.count(
                crossAxisCount: 2,
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                childAspectRatio: 1.7,
                children: [
                  _StatTile(
                    icon: Icons.work_outline,
                    value: totals[0],
                    label: t('home.statJobs'),
                    onTap: () => widget.onNavigateTab(2),
                  ),
                  _StatTile(
                    icon: Icons.construction_outlined,
                    value: totals[1],
                    label: t('home.statEquipment'),
                    onTap: () => Navigator.of(context).push(
                      MaterialPageRoute(builder: (_) => const EquipmentListScreen()),
                    ),
                  ),
                  _StatTile(
                    icon: Icons.inventory_2_outlined,
                    value: totals[2],
                    label: t('home.statMaterials'),
                    onTap: () => Navigator.of(context).push(
                      MaterialPageRoute(builder: (_) => const MaterialListingsScreen()),
                    ),
                  ),
                  _StatTile(icon: Icons.map_outlined, value: 81, label: t('home.statProvinces')),
                ],
              ),
            ],
          ),
        );
      },
    );
  }
}

class _StatTile extends StatelessWidget {
  final IconData icon;
  final int value;
  final String label;
  final VoidCallback? onTap;

  const _StatTile({required this.icon, required this.value, required this.label, this.onTap});

  @override
  Widget build(BuildContext context) {
    final content = Column(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        Container(
          width: 36,
          height: 36,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: AppColors.gold500.withValues(alpha: 0.1),
            shape: BoxShape.circle,
            border: Border.all(color: AppColors.gold500.withValues(alpha: 0.25)),
          ),
          child: Icon(icon, color: AppColors.gold400, size: 17),
        ),
        const SizedBox(height: 6),
        Text(
          '$value',
          style: const TextStyle(color: AppColors.gold400, fontSize: 20, fontWeight: FontWeight.w700),
        ),
        Text(
          label,
          textAlign: TextAlign.center,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: const TextStyle(color: AppColors.silver500, fontSize: 10),
        ),
      ],
    );

    if (onTap == null) return content;
    return InkWell(borderRadius: BorderRadius.circular(12), onTap: onTap, child: content);
  }
}

/// Ana sayfadaki "Nasıl Çalışır" 3 adımlık anlatım bloğu — web'deki karşılığıyla aynı metinler.
class _HowItWorks extends StatelessWidget {
  const _HowItWorks();

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    final steps = [
      ('01', t('home.step1Title'), t('home.step1Desc')),
      ('02', t('home.step2Title'), t('home.step2Desc')),
      ('03', t('home.step3Title'), t('home.step3Desc')),
    ];
    return Column(
      crossAxisAlignment: CrossAxisAlignment.center,
      children: [
        Text(
          t('home.howItWorks'),
          style: const TextStyle(color: AppColors.silver300, fontSize: 18, fontWeight: FontWeight.w700),
        ),
        const SizedBox(height: 18),
        for (final step in steps)
          Padding(
            padding: const EdgeInsets.only(bottom: 16),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  width: 36,
                  height: 36,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    border: Border.all(color: AppColors.gold500),
                  ),
                  child: Text(
                    step.$1,
                    style: const TextStyle(color: AppColors.gold400, fontWeight: FontWeight.w700, fontSize: 13),
                  ),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        step.$2,
                        style: const TextStyle(color: AppColors.silver300, fontWeight: FontWeight.w600, fontSize: 14.5),
                      ),
                      const SizedBox(height: 3),
                      Text(
                        step.$3,
                        style: const TextStyle(color: AppColors.silver500, fontSize: 12.5, height: 1.4),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
      ],
    );
  }
}

({String emoji, String conditionKey}) _weatherKindFromCode(int code) {
  if (code == 0) return (emoji: '☀️', conditionKey: 'clear');
  if (code == 1 || code == 2) return (emoji: '🌤️', conditionKey: 'partlyCloudy');
  if (code == 3) return (emoji: '☁️', conditionKey: 'cloudy');
  if (code == 45 || code == 48) return (emoji: '🌫️', conditionKey: 'fog');
  if (code >= 51 && code <= 57) return (emoji: '🌦️', conditionKey: 'drizzle');
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return (emoji: '🌧️', conditionKey: 'rain');
  if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) return (emoji: '❄️', conditionKey: 'snow');
  if (code >= 95) return (emoji: '⛈️', conditionKey: 'storm');
  return (emoji: '☁️', conditionKey: 'cloudy');
}

class _WeatherDay {
  final DateTime date;
  final int weatherCode;
  final int tempMin;
  final int tempMax;
  const _WeatherDay({required this.date, required this.weatherCode, required this.tempMin, required this.tempMax});
}

class _WeatherSummary {
  final int temperature;
  final int weatherCode;
  final int windSpeed;
  final int todayMin;
  final int todayMax;
  final List<_WeatherDay> week;
  const _WeatherSummary({
    required this.temperature,
    required this.weatherCode,
    required this.windSpeed,
    required this.todayMin,
    required this.todayMax,
    required this.week,
  });
}

const _istanbulLat = 41.0082;
const _istanbulLon = 28.9784;

/// Ana sayfadaki hava durumu özeti — web'deki WeatherWidget'ın mobil karşılığı.
/// Web konumu tarayıcı geolocation'ıyla çözüyor; mobilde bu paket hiç
/// kullanılmadığından (bkz. weather_screen.dart'ın il/ilçe seçici deseni),
/// burada da sabit İstanbul konumuna düşülüyor.
class _WeatherHomeWidget extends StatefulWidget {
  const _WeatherHomeWidget();

  @override
  State<_WeatherHomeWidget> createState() => _WeatherHomeWidgetState();
}

class _WeatherHomeWidgetState extends State<_WeatherHomeWidget> {
  _WeatherSummary? _weather;
  bool _error = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final uri = Uri.parse(
        'https://api.open-meteo.com/v1/forecast?latitude=$_istanbulLat&longitude=$_istanbulLon&current=temperature_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&forecast_days=7&timezone=auto',
      );
      final res = await http.get(uri);
      final data = jsonDecode(res.body) as Map<String, dynamic>;
      final current = data['current'] as Map<String, dynamic>;
      final daily = data['daily'] as Map<String, dynamic>;
      final dates = daily['time'] as List;
      final week = List.generate(
        dates.length,
        (i) => _WeatherDay(
          date: DateTime.parse(dates[i] as String),
          weatherCode: (daily['weather_code'][i] as num).toInt(),
          tempMin: (daily['temperature_2m_min'][i] as num).round(),
          tempMax: (daily['temperature_2m_max'][i] as num).round(),
        ),
      );
      if (!mounted) return;
      setState(() => _weather = _WeatherSummary(
            temperature: (current['temperature_2m'] as num).round(),
            weatherCode: (current['weather_code'] as num).toInt(),
            windSpeed: (current['wind_speed_10m'] as num).round(),
            todayMin: week.first.tempMin,
            todayMax: week.first.tempMax,
            week: week,
          ));
    } catch (_) {
      if (mounted) setState(() => _error = true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    if (_error) return const SizedBox.shrink();
    final weather = _weather;
    if (weather == null) {
      return Container(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 18),
        decoration: BoxDecoration(
          color: AppColors.ink900,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: AppColors.ink700),
        ),
        child: Row(
          children: [
            const SizedBox(
              width: 10,
              height: 10,
              child: CircularProgressIndicator(strokeWidth: 2, color: AppColors.gold400),
            ),
            const SizedBox(width: 10),
            Text(t('home.weatherWidget.loading'), style: const TextStyle(color: AppColors.silver500, fontSize: 13)),
          ],
        ),
      );
    }

    final kind = _weatherKindFromCode(weather.weatherCode);
    final showFrost = weather.todayMin <= 0;
    final showHeat = weather.todayMax >= 33;
    final showWind = weather.windSpeed >= 40;

    return InkWell(
      borderRadius: BorderRadius.circular(16),
      onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const WeatherScreen())),
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: AppColors.ink900,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: AppColors.ink700),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Text(kind.emoji, style: const TextStyle(fontSize: 32)),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '${weather.temperature}°  ·  ${t('home.weatherWidget.conditions.${kind.conditionKey}')}',
                        style: const TextStyle(color: AppColors.silver300, fontWeight: FontWeight.w700, fontSize: 15),
                      ),
                      Text(
                        '${weather.todayMin}° / ${weather.todayMax}°',
                        style: const TextStyle(color: AppColors.silver500, fontSize: 12),
                      ),
                    ],
                  ),
                ),
                const Icon(Icons.chevron_right, color: AppColors.gold400, size: 20),
              ],
            ),
            const SizedBox(height: 12),
            SizedBox(
              height: 64,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: weather.week.length,
                separatorBuilder: (_, __) => const SizedBox(width: 10),
                itemBuilder: (context, i) {
                  final day = weather.week[i];
                  final dayKind = _weatherKindFromCode(day.weatherCode);
                  return SizedBox(
                    width: 42,
                    child: Column(
                      children: [
                        Text(
                          i == 0 ? t('home.weatherWidget.today') : _weekdayShort(day.date),
                          style: const TextStyle(color: AppColors.silver500, fontSize: 10),
                        ),
                        const SizedBox(height: 4),
                        Text(dayKind.emoji, style: const TextStyle(fontSize: 16)),
                        const SizedBox(height: 4),
                        Text('${day.tempMax}°', style: const TextStyle(color: AppColors.silver300, fontSize: 10)),
                      ],
                    ),
                  );
                },
              ),
            ),
            if (showFrost || showHeat || showWind) ...[
              const SizedBox(height: 10),
              if (showFrost)
                _WeatherWarning(
                  icon: '❄️',
                  title: t('home.weatherWidget.frostWarningTitle'),
                  text: t('home.weatherWidget.frostWarningText'),
                ),
              if (showHeat)
                _WeatherWarning(
                  icon: '🔥',
                  title: t('home.weatherWidget.heatWarningTitle'),
                  text: t('home.weatherWidget.heatWarningText'),
                ),
              if (showWind)
                _WeatherWarning(
                  icon: '💨',
                  title: t('home.weatherWidget.windWarningTitle'),
                  text: t('home.weatherWidget.windWarningText'),
                ),
            ],
          ],
        ),
      ),
    );
  }
}

String _weekdayShort(DateTime date) {
  const labels = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
  return labels[date.weekday - 1];
}

class _WeatherWarning extends StatelessWidget {
  final String icon;
  final String title;
  final String text;
  const _WeatherWarning({required this.icon, required this.title, required this.text});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(top: 6),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(icon, style: const TextStyle(fontSize: 13)),
          const SizedBox(width: 6),
          Expanded(
            child: Text.rich(
              TextSpan(
                children: [
                  TextSpan(text: '$title ', style: const TextStyle(color: AppColors.gold400, fontWeight: FontWeight.w600, fontSize: 11)),
                  TextSpan(text: text, style: const TextStyle(color: AppColors.silver500, fontSize: 11)),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// Ana sayfadaki ücret endeksi özeti — web'deki WageSummaryWidget'ın mobil
/// karşılığı. Geolocation yok, dolayısıyla sadece "Türkiye Ortalaması" kartı
/// gösteriliyor (web'deki yerel/il bazlı ikinci kart atlanıyor).
class _WageSummaryHomeWidget extends StatefulWidget {
  final void Function(int tabIndex) onNavigateTab;
  const _WageSummaryHomeWidget({required this.onNavigateTab});

  @override
  State<_WageSummaryHomeWidget> createState() => _WageSummaryHomeWidgetState();
}

class _WageSummaryHomeWidgetState extends State<_WageSummaryHomeWidget> {
  final _api = ApiClient();
  List<Map<String, dynamic>> _items = [];
  int _index = 0;
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  Future<void> _load() async {
    try {
      final raw = await _api.get('/wage-index/homepage-summary');
      final items = ((raw as Map)['items'] as List).cast<Map<String, dynamic>>();
      if (!mounted) return;
      setState(() => _items = items);
      if (items.length > 1) {
        _timer = Timer.periodic(const Duration(milliseconds: 4500), (_) {
          if (mounted) setState(() => _index = (_index + 1) % _items.length);
        });
      }
    } catch (_) {
      // sessizce geç — widget sadece veri varsa gösterilir
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    if (_items.isEmpty) return const SizedBox.shrink();
    final item = _items[_index];
    final label = tradeCategories.labelFor(item['tradeCategory'] as String);
    final amount = (item['averageAmount'] as num).round();
    final sampleSize = (item['sampleSize'] as num).toInt();

    return InkWell(
      borderRadius: BorderRadius.circular(16),
      onTap: () => widget.onNavigateTab(1),
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: AppColors.ink900,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: AppColors.ink700),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              t('home.wageWidget.nationalTitle'),
              style: const TextStyle(color: AppColors.silver500, fontSize: 11, fontWeight: FontWeight.w600),
            ),
            const SizedBox(height: 6),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  child: Text(label,
                      style: const TextStyle(color: AppColors.silver300, fontSize: 14, fontWeight: FontWeight.w600),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis),
                ),
                Text('$amount ₺', style: const TextStyle(color: AppColors.gold400, fontSize: 17, fontWeight: FontWeight.w700)),
              ],
            ),
            const SizedBox(height: 6),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  t('home.wageWidget.sampleSizeNote', vars: {'count': '$sampleSize'}),
                  style: const TextStyle(color: AppColors.silver500, fontSize: 11),
                ),
                if (_items.length > 1)
                  Row(
                    children: [
                      for (var i = 0; i < _items.length; i++)
                        Container(
                          margin: const EdgeInsets.only(left: 3),
                          width: 4,
                          height: 4,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            color: i == _index ? AppColors.gold400 : AppColors.ink700,
                          ),
                        ),
                    ],
                  ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

/// Ana sayfadaki güven şeridi — web'deki 4 ilkelik ("Güven/Tecrübe/Teknoloji/
/// Gelecek") şeritle aynı.
class _TrustStrip extends StatelessWidget {
  const _TrustStrip();

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    final pillars = [
      (Icons.shield_outlined, t('home.pillarTrust')),
      (Icons.construction_outlined, t('home.pillarExperience')),
      (Icons.settings_outlined, t('home.pillarTech')),
      (Icons.rocket_launch_outlined, t('home.pillarFuture')),
    ];
    return Wrap(
      alignment: WrapAlignment.center,
      spacing: 20,
      runSpacing: 12,
      children: pillars
          .map(
            (p) => Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 28,
                  height: 28,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: AppColors.gold500.withValues(alpha: 0.1),
                    shape: BoxShape.circle,
                    border: Border.all(color: AppColors.gold500.withValues(alpha: 0.2)),
                  ),
                  child: Icon(p.$1, color: AppColors.gold500, size: 15),
                ),
                const SizedBox(width: 8),
                Text(p.$2, style: const TextStyle(color: AppColors.gold500, fontWeight: FontWeight.w600, fontSize: 13)),
              ],
            ),
          )
          .toList(),
    );
  }
}

/// Misafir kullanıcıya gösterilen son kayıt çağrısı — web'deki final CTA
/// bölümüyle aynı, yalnızca oturum açılmamışken gösterilir.
class _GuestCta extends StatelessWidget {
  const _GuestCta();

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    return Container(
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [AppColors.ink900, AppColors.ink950],
        ),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.gold500.withValues(alpha: 0.2)),
      ),
      child: Column(
        children: [
          Text(
            t('home.ctaHeading'),
            textAlign: TextAlign.center,
            style: const TextStyle(color: AppColors.silver300, fontSize: 18, fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 10),
          Text(
            t('home.ctaDesc'),
            textAlign: TextAlign.center,
            style: const TextStyle(color: AppColors.silver500, fontSize: 13, height: 1.4),
          ),
          const SizedBox(height: 18),
          ElevatedButton(
            onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const RegisterScreen())),
            child: Text(t('home.ctaButton')),
          ),
        ],
      ),
    );
  }
}
