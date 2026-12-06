import 'package:intl/intl.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/api_client.dart';
import '../../core/auth_store.dart';
import '../../core/constants.dart';
import '../../core/locale_store.dart';
import '../../models/index_point.dart';
import '../../theme/app_theme.dart';
import '../../widgets/app_dropdown.dart';
import '../material_listings/material_listings_screen.dart';
import '../weather/weather_screen.dart';
import '../../widgets/supplier_spotlight.dart';
import '../../widgets/wage_index_chart.dart';
import '../auth/login_screen.dart';
import 'submit_price_screen.dart';

enum _IndexMode { labor, material }

class MarketIndexScreen extends StatefulWidget {
  const MarketIndexScreen({super.key});

  @override
  State<MarketIndexScreen> createState() => _MarketIndexScreenState();
}

class _MarketIndexScreenState extends State<MarketIndexScreen> {
  final _numberFormat = NumberFormat.decimalPattern('tr_TR');

  _IndexMode _mode = _IndexMode.labor;
  String _category = tradeCategories.first.value;
  String _city = turkishProvinces.first;

  bool _isLoading = true;
  String? _error;
  List<IndexPoint> _points = [];

  AuthStore? _authStore;
  bool? _wasAuthenticated;

  @override
  void initState() {
    super.initState();
    // AuthStore.init() güvenli depodan oturumu asenkron olarak yükler; bu sekme
    // uygulama açılışında diğer tüm sekmelerle birlikte hemen oluşturulduğundan,
    // oturum yüklenmeden istek atarsak kullanıcı giriş yapmış olsa bile anlık
    // "oturum gerekli" hatası görünür. Oturum durumu netleşene kadar bekle.
    final auth = context.read<AuthStore>();
    _authStore = auth;
    auth.addListener(_onAuthChanged);
    _maybeLoad();
  }

  void _onAuthChanged() => _maybeLoad();

  void _maybeLoad() {
    final auth = _authStore;
    if (auth == null || auth.isLoading) return;
    final authenticated = auth.isAuthenticated;
    if (authenticated && authenticated != _wasAuthenticated) {
      _wasAuthenticated = authenticated;
      _load();
    } else {
      _wasAuthenticated = authenticated;
    }
  }

  @override
  void dispose() {
    _authStore?.removeListener(_onAuthChanged);
    super.dispose();
  }

  List<Option> get _categoryOptions => _mode == _IndexMode.labor ? tradeCategories : materialTypes;

  Future<void> _load() async {
    setState(() {
      _isLoading = true;
      _error = null;
    });
    try {
      final path = _mode == _IndexMode.labor ? '/wage-index' : '/material-index';
      final categoryKey = _mode == _IndexMode.labor ? 'tradeCategory' : 'materialType';
      final raw = await context
          .read<AuthStore>()
          .authorizedGet(path, query: {categoryKey: _category, 'city': _city});
      final list = (raw as List)
          .map((e) => _mode == _IndexMode.labor
              ? IndexPoint.fromWageJson(e as Map<String, dynamic>)
              : IndexPoint.fromMaterialJson(e as Map<String, dynamic>))
          .toList();
      setState(() => _points = list);
    } on ApiException catch (e) {
      setState(() => _error = e.message);
    } catch (_) {
      setState(() => _error = context.read<LocaleStore>().t('marketIndex.connectionError'));
    } finally {
      setState(() => _isLoading = false);
    }
  }

  void _onModeChanged(_IndexMode mode) {
    setState(() {
      _mode = mode;
      _category = _categoryOptions.first.value;
    });
    _load();
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    final authStore = context.watch<AuthStore>();
    if (authStore.isLoading) {
      return Scaffold(
        appBar: AppBar(title: Text(t('marketIndex.title'))),
        body: const Center(child: CircularProgressIndicator(color: AppColors.gold500)),
      );
    }
    if (!authStore.isAuthenticated) {
      return Scaffold(
        appBar: AppBar(title: Text(t('marketIndex.title'))),
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  t('marketIndex.loginRequired'),
                  textAlign: TextAlign.center,
                  style: const TextStyle(color: AppColors.silver400),
                ),
                const SizedBox(height: 16),
                ElevatedButton(
                  onPressed: () => Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const LoginScreen()),
                  ),
                  child: Text(t('auth.loginButton')),
                ),
              ],
            ),
          ),
        ),
      );
    }
    final userRole = authStore.user?.role;
    final canShare = _mode == _IndexMode.labor || userRole == 'SUPPLIER';
    return Scaffold(
      appBar: AppBar(
        title: Text(t('marketIndex.title')),
        actions: [
          IconButton(
            tooltip: t('marketIndex.weatherTooltip'),
            icon: const Icon(Icons.wb_sunny_outlined),
            onPressed: () => Navigator.of(context).push(
              MaterialPageRoute(builder: (_) => const WeatherScreen()),
            ),
          ),
          IconButton(
            tooltip: t('marketIndex.materialTooltip'),
            icon: const Icon(Icons.storefront_outlined),
            onPressed: () => Navigator.of(context).push(
              MaterialPageRoute(builder: (_) => const MaterialListingsScreen()),
            ),
          ),
        ],
      ),
      floatingActionButton: canShare
          ? FloatingActionButton.extended(
              onPressed: () async {
                final shared = await Navigator.of(context).push<bool>(
                  MaterialPageRoute(builder: (_) => SubmitPriceScreen(isLabor: _mode == _IndexMode.labor)),
                );
                if (shared == true) _load();
              },
              backgroundColor: AppColors.gold500,
              foregroundColor: AppColors.ink950,
              icon: const Icon(Icons.add),
              label: Text(t('marketIndex.shareInfo')),
            )
          : null,
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          const SupplierSpotlight(),
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: _ModeButton(
                  label: t('marketIndex.laborMode'),
                  selected: _mode == _IndexMode.labor,
                  onTap: () => _onModeChanged(_IndexMode.labor),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: _ModeButton(
                  label: t('marketIndex.materialMode'),
                  selected: _mode == _IndexMode.material,
                  onTap: () => _onModeChanged(_IndexMode.material),
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          AppDropdown(
            label: _mode == _IndexMode.labor ? t('marketIndex.professionLabel') : t('marketIndex.materialLabel'),
            value: _category,
            options: _categoryOptions,
            onChanged: (v) {
              setState(() => _category = v);
              _load();
            },
          ),
          AppDropdown(
            label: t('marketIndex.cityLabel'),
            value: _city,
            options: turkishProvinces.map((p) => Option(p, p)).toList(),
            onChanged: (v) {
              setState(() => _city = v);
              _load();
            },
          ),
          const SizedBox(height: 8),
          if (_isLoading) const Center(child: Padding(padding: EdgeInsets.all(24), child: CircularProgressIndicator(color: AppColors.gold500))),
          if (!_isLoading && _error != null)
            Padding(
              padding: const EdgeInsets.all(12),
              child: Text(_error!, style: const TextStyle(color: AppColors.red400)),
            ),
          if (!_isLoading && _error == null && _points.isEmpty)
            Padding(
              padding: const EdgeInsets.all(12),
              child: Text(
                t('marketIndex.noData'),
                style: const TextStyle(color: AppColors.silver500),
              ),
            ),
          if (!_isLoading && _error == null && _points.length >= 2) ...[
            WageIndexChart(points: _points, unitLabel: _points.first.unit != null ? '₺/${_points.first.unit}' : '₺'),
            const SizedBox(height: 12),
          ],
          ..._points.map((p) => _IndexCard(point: p, numberFormat: _numberFormat)),
        ],
      ),
    );
  }
}

class _ModeButton extends StatelessWidget {
  final String label;
  final bool selected;
  final VoidCallback onTap;

  const _ModeButton({required this.label, required this.selected, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Material(
      color: selected ? AppColors.gold500 : AppColors.ink900,
      borderRadius: BorderRadius.circular(8),
      child: InkWell(
        borderRadius: BorderRadius.circular(8),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 12),
          alignment: Alignment.center,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(8),
            border: Border.all(color: selected ? AppColors.gold500 : AppColors.ink700),
          ),
          child: Text(
            label,
            style: TextStyle(
              color: selected ? AppColors.ink950 : AppColors.silver400,
              fontWeight: FontWeight.w600,
            ),
          ),
        ),
      ),
    );
  }
}

class _IndexCard extends StatelessWidget {
  final IndexPoint point;
  final NumberFormat numberFormat;

  const _IndexCard({required this.point, required this.numberFormat});

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    final unitSuffix = point.unit != null ? '₺/${point.unit}' : '₺';
    return Card(
      margin: const EdgeInsets.only(bottom: 10),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(point.month, style: Theme.of(context).textTheme.titleMedium),
            const SizedBox(height: 4),
            Text(
              t('marketIndex.stats', vars: {
                'avg': numberFormat.format(point.averageAmount),
                'median': numberFormat.format(point.medianAmount),
                'unit': unitSuffix,
              }),
              style: const TextStyle(color: AppColors.silver400, fontSize: 13),
            ),
            const SizedBox(height: 2),
            Text(t('marketIndex.sampleSize', vars: {'count': point.sampleSize.toString()}),
                style: const TextStyle(color: AppColors.silver500, fontSize: 12)),
            if (point.expectationAverage != null) ...[
              const SizedBox(height: 4),
              Text(
                t('marketIndex.expectation', vars: {
                  'value': numberFormat.format(point.expectationAverage),
                  'unit': unitSuffix,
                }),
                style: const TextStyle(color: AppColors.green400, fontSize: 12),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
