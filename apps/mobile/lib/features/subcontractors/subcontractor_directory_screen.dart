import 'dart:async';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/api_client.dart';
import '../../core/auth_store.dart';
import '../../core/constants.dart';
import '../../core/locale_store.dart';
import '../../models/subcontractor.dart';
import '../../theme/app_theme.dart';
import '../../widgets/directory_filter_bar.dart';
import '../auth/login_screen.dart';
import 'subcontractor_detail_screen.dart';

class SubcontractorDirectoryScreen extends StatefulWidget {
  const SubcontractorDirectoryScreen({super.key});

  @override
  State<SubcontractorDirectoryScreen> createState() => _SubcontractorDirectoryScreenState();
}

class _SubcontractorDirectoryScreenState extends State<SubcontractorDirectoryScreen> {
  final _api = ApiClient();
  String _tradeCategory = '';
  String _accountCategory = '';
  String _city = '';
  String _district = '';
  String _q = '';
  Timer? _qDebounce;
  bool _isLoading = true;
  String? _error;
  List<SubcontractorDirectoryEntry> _subcontractors = [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _qDebounce?.cancel();
    super.dispose();
  }

  void _onQueryChanged(String value) {
    _q = value;
    _qDebounce?.cancel();
    _qDebounce = Timer(const Duration(milliseconds: 400), _load);
  }

  Future<void> _openSubcontractor(String id) async {
    final t = context.read<LocaleStore>().t;
    var role = context.read<AuthStore>().user?.role;
    if (role == null) {
      await Navigator.of(context).push(MaterialPageRoute(builder: (_) => const LoginScreen()));
      if (!mounted) return;
      if (!context.read<AuthStore>().isAuthenticated) return;
      role = context.read<AuthStore>().user?.role;
    }
    if (role != 'COMPANY' && role != 'SUBCONTRACTOR') {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(t('subcontractors.directory.companyOnlyNotice'))),
      );
      return;
    }
    if (!mounted) return;
    Navigator.of(context).push(MaterialPageRoute(builder: (_) => SubcontractorDetailScreen(id: id)));
  }

  Future<void> _load() async {
    setState(() {
      _isLoading = true;
      _error = null;
    });
    try {
      final raw = await _api.get('/subcontractors', query: {
        if (_tradeCategory.isNotEmpty) 'tradeCategory': _tradeCategory,
        if (_accountCategory.isNotEmpty) 'accountCategory': _accountCategory,
        if (_city.isNotEmpty) 'city': _city,
        if (_district.isNotEmpty) 'district': _district,
        if (_q.trim().isNotEmpty) 'q': _q.trim(),
      });
      final map = raw as Map<String, dynamic>;
      final items = (map['items'] as List)
          .map((e) => SubcontractorDirectoryEntry.fromJson(e as Map<String, dynamic>))
          .toList();
      setState(() => _subcontractors = items);
    } on ApiException catch (e) {
      setState(() => _error = e.message);
    } catch (_) {
      setState(() => _error = context.read<LocaleStore>().t('subcontractors.connectionError'));
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    final subcontractorAccountCategories = accountCategoriesForRole('SUBCONTRACTOR');
    return Scaffold(
      appBar: AppBar(title: Text(t('subcontractors.directory.title'))),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: Text(
              t('subcontractors.directory.hint'),
              style: const TextStyle(color: AppColors.silver500, fontSize: 13),
            ),
          ),
          TextField(
            onChanged: _onQueryChanged,
            decoration: InputDecoration(
              labelText: t('subcontractors.directory.searchLabel'),
              hintText: t('subcontractors.directory.searchPlaceholder'),
              prefixIcon: const Icon(Icons.search, color: AppColors.silver500),
            ),
          ),
          const SizedBox(height: 12),
          DirectoryFilterBar(
            tradeCategory: _tradeCategory,
            accountCategory: _accountCategory,
            city: _city,
            district: _district,
            tradeLabel: t('subcontractors.directory.tradeLabel'),
            allTradesLabel: t('subcontractors.directory.allTrades'),
            accountCategoryLabel: t('subcontractors.directory.accountCategoryLabel'),
            allAccountCategoriesLabel: t('subcontractors.directory.allAccountCategories'),
            accountCategories: subcontractorAccountCategories,
            onTradeCategoryChanged: (v) {
              setState(() => _tradeCategory = v);
              _load();
            },
            onAccountCategoryChanged: (v) {
              setState(() => _accountCategory = v);
              _load();
            },
            onCityChanged: (v) {
              setState(() {
                _city = v;
                _district = '';
              });
              _load();
            },
            onDistrictChanged: (v) {
              setState(() => _district = v);
              _load();
            },
          ),
          if (_isLoading)
            const Padding(
              padding: EdgeInsets.all(24),
              child: Center(child: CircularProgressIndicator(color: AppColors.gold500)),
            ),
          if (!_isLoading && _error != null)
            Padding(
              padding: const EdgeInsets.all(12),
              child: Text(_error!, style: const TextStyle(color: AppColors.red400)),
            ),
          if (!_isLoading && _error == null && _subcontractors.isEmpty)
            Padding(
              padding: const EdgeInsets.all(12),
              child: Text(t('subcontractors.directory.noResults'), style: const TextStyle(color: AppColors.silver500)),
            ),
          ..._subcontractors.map(
            (s) => Card(
              margin: const EdgeInsets.only(bottom: 10),
              child: ListTile(
                title: Text(s.companyName, style: Theme.of(context).textTheme.titleMedium),
                subtitle: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '${s.city}${s.district != null ? ' / ${s.district}' : ''}',
                      style: const TextStyle(color: AppColors.silver500),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      accountCategoryLabel(s.accountCategory),
                      style: const TextStyle(color: AppColors.silver500, fontSize: 11),
                    ),
                  ],
                ),
                trailing: Text(
                  s.tradeCategories.isNotEmpty ? tradeCategories.labelFor(s.tradeCategories.first) : '',
                  style: const TextStyle(color: AppColors.gold400, fontSize: 12),
                ),
                onTap: () => _openSubcontractor(s.id),
              ),
            ),
          ),
        ],
      ),
    );
  }
}