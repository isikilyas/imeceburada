import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'home_screen.dart';
import '../market_index/market_index_screen.dart';
import '../jobs/jobs_list_screen.dart';
import '../site_radar/site_radar_screen.dart';
import '../attendance/attendance_sites_screen.dart';
import '../profile/profile_screen.dart';
import '../../core/auth_store.dart';
import '../../core/locale_store.dart';
import '../../core/push_notifications.dart';
import '../../theme/app_theme.dart';

/// Faz 1 mobil kapsamı tamamlandı: Ana Sayfa, Piyasa, İlanlar, Radar ve
/// Profil sekmelerinin hepsi işlevsel. Puantaj sekmesi COMPANY/SUBCONTRACTOR/
/// CANDIDATE rollerinde ek bir 6. sekme olarak gösterilir — web'deki
/// role-quick-access ile aynı görünürlük kuralı (bkz. `showAttendance`).
class RootTabs extends StatefulWidget {
  const RootTabs({super.key});

  @override
  State<RootTabs> createState() => _RootTabsState();
}

class _AttendanceTabIcon extends StatelessWidget {
  final bool selected;
  const _AttendanceTabIcon({required this.selected});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 3),
      decoration: BoxDecoration(
        color: AppColors.green400.withValues(alpha: selected ? 0.28 : 0.16),
        borderRadius: BorderRadius.circular(10),
      ),
      child: const Icon(Icons.fact_check_outlined, color: AppColors.green400, size: 22),
    );
  }
}

class _RootTabsState extends State<RootTabs> {
  int _index = 0;
  String? _pushInitForUserId;

  void _goToTab(int index) => setState(() => _index = index);

  @override
  void initState() {
    super.initState();
    pendingDeepLink.addListener(_onDeepLink);
  }

  @override
  void dispose() {
    pendingDeepLink.removeListener(_onDeepLink);
    super.dispose();
  }

  /// Bildirime dokunulduğunda (ör. yevmiye hatırlatması) ilgili sekmeye geçer
  /// — Puantaj sekmesi gösteriliyorsa her zaman listedeki son sekmedir (bkz.
  /// `build` içindeki `screens`).
  void _onDeepLink() {
    if (pendingDeepLink.value != 'attendance') return;
    pendingDeepLink.value = null;
    final role = context.read<AuthStore>().user?.role;
    final showAttendance = role == 'COMPANY' || role == 'SUBCONTRACTOR' || role == 'CANDIDATE';
    if (showAttendance) _goToTab(5);
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    final authStore = context.watch<AuthStore>();
    final role = authStore.user?.role;
    final showAttendance = role == 'COMPANY' || role == 'SUBCONTRACTOR' || role == 'CANDIDATE';

    final userId = authStore.user?.id;
    if (userId != null && userId != _pushInitForUserId) {
      _pushInitForUserId = userId;
      PushNotifications.init(authStore);
    }

    final screens = [
      HomeScreen(onNavigateTab: _goToTab),
      const MarketIndexScreen(),
      const JobsListScreen(),
      const SiteRadarScreen(),
      const ProfileScreen(),
      if (showAttendance) const AttendanceSitesScreen(),
    ];

    final index = _index >= screens.length ? 0 : _index;

    return Scaffold(
      body: IndexedStack(index: index, children: screens),
      bottomNavigationBar: BottomNavigationBar(
        currentIndex: index,
        onTap: _goToTab,
        type: BottomNavigationBarType.fixed,
        backgroundColor: AppColors.ink900,
        selectedFontSize: 11.5,
        unselectedFontSize: 11.5,
        items: [
          BottomNavigationBarItem(icon: const Icon(Icons.home_outlined), label: t('nav.home')),
          BottomNavigationBarItem(icon: const Icon(Icons.show_chart), label: t('nav.market')),
          BottomNavigationBarItem(icon: const Icon(Icons.work_outline), label: t('nav.listings')),
          BottomNavigationBarItem(icon: const Icon(Icons.map_outlined), label: t('nav.radar')),
          BottomNavigationBarItem(icon: const Icon(Icons.person_outline), label: t('nav.profile')),
          // Diğer sekmelerden bilerek ayrı: ikon rengi seçili/seçili-değil
          // durumundan bağımsız hep yeşil — kullanıcı girişte ilk bakışta
          // fark etsin diye (talep üzerine).
          if (showAttendance)
            BottomNavigationBarItem(
              icon: const _AttendanceTabIcon(selected: false),
              activeIcon: const _AttendanceTabIcon(selected: true),
              label: t('nav.attendance'),
            ),
        ],
      ),
    );
  }
}
