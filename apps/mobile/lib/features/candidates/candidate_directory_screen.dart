import 'dart:async';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/api_client.dart';
import '../../core/auth_store.dart';
import '../../core/constants.dart';
import '../../core/locale_store.dart';
import '../../models/candidate_directory.dart';
import '../../theme/app_theme.dart';
import '../../widgets/directory_filter_bar.dart';
import '../../widgets/star_rating.dart';
import '../auth/login_screen.dart';
import 'candidate_detail_screen.dart';

class CandidateDirectoryScreen extends StatefulWidget {
  const CandidateDirectoryScreen({super.key});

  @override
  State<CandidateDirectoryScreen> createState() => _CandidateDirectoryScreenState();
}

class _CandidateDirectoryScreenState extends State<CandidateDirectoryScreen> {
  final _api = ApiClient();
  String _tradeCategory = '';
  String _accountCategory = '';
  String _city = '';
  String _district = '';
  String _skill = '';
  Timer? _skillDebounce;
  bool _isLoading = true;
  String? _error;
  List<CandidateDirectoryEntry> _candidates = [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _skillDebounce?.cancel();
    super.dispose();
  }

  void _onSkillChanged(String value) {
    _skill = value;
    _skillDebounce?.cancel();
    _skillDebounce = Timer(const Duration(milliseconds: 400), _load);
  }

  Future<void> _openCandidate(String id) async {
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
        SnackBar(content: Text(t('candidates.directory.companyOnlyNotice'))),
      );
      return;
    }
    if (!mounted) return;
    Navigator.of(context).push(MaterialPageRoute(builder: (_) => CandidateDetailScreen(id: id)));
  }

  Future<void> _load() async {
    setState(() {
      _isLoading = true;
      _error = null;
    });
    try {
      final raw = await _api.get('/candidates', query: {
        if (_tradeCategory.isNotEmpty) 'tradeCategory': _tradeCategory,
        if (_accountCategory.isNotEmpty) 'accountCategory': _accountCategory,
        if (_city.isNotEmpty) 'city': _city,
        if (_district.isNotEmpty) 'district': _district,
        if (_skill.trim().isNotEmpty) 'skill': _skill.trim(),
      });
      final map = raw as Map<String, dynamic>;
      final items =
          (map['items'] as List).map((e) => CandidateDirectoryEntry.fromJson(e as Map<String, dynamic>)).toList();
      setState(() => _candidates = items);
    } on ApiException catch (e) {
      setState(() => _error = e.message);
    } catch (_) {
      setState(() => _error = context.read<LocaleStore>().t('candidates.connectionError'));
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    final candidateAccountCategories = accountCategoriesForRole('CANDIDATE');
    return Scaffold(
      appBar: AppBar(title: Text(t('candidates.directory.title'))),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          TextField(
            onChanged: _onSkillChanged,
            decoration: InputDecoration(
              labelText: t('candidates.directory.skillLabel'),
              hintText: t('candidates.directory.skillPlaceholder'),
              prefixIcon: const Icon(Icons.search, color: AppColors.silver500),
            ),
          ),
          const SizedBox(height: 12),
          DirectoryFilterBar(
            tradeCategory: _tradeCategory,
            accountCategory: _accountCategory,
            city: _city,
            district: _district,
            tradeLabel: t('candidates.directory.tradeLabel'),
            allTradesLabel: t('candidates.directory.allTrades'),
            accountCategoryLabel: t('candidates.directory.accountCategoryLabel'),
            allAccountCategoriesLabel: t('candidates.directory.allAccountCategories'),
            accountCategories: candidateAccountCategories,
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
          if (!_isLoading && _error == null && _candidates.isEmpty)
            Padding(
              padding: const EdgeInsets.all(12),
              child: Text(t('candidates.directory.noResults'), style: const TextStyle(color: AppColors.silver500)),
            ),
          ..._candidates.map(
            (c) => Card(
              margin: const EdgeInsets.only(bottom: 10),
              child: ListTile(
                title: Row(
                  children: [
                    Expanded(child: Text(c.fullName, style: Theme.of(context).textTheme.titleMedium)),
                    Text(
                      c.availabilityStatus == 'AVAILABLE' ? '🟢' : '🔴',
                      style: const TextStyle(fontSize: 14),
                    ),
                  ],
                ),
                subtitle: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      t('candidates.directory.itemSubtitle', vars: {
                        'location': '${c.city}${c.district != null ? ' / ${c.district}' : ''}',
                        'years': c.experienceYears.toString(),
                      }),
                      style: const TextStyle(color: AppColors.silver500),
                    ),
                    if (c.averageRating != null) ...[
                      const SizedBox(height: 2),
                      StarRating(averageRating: c.averageRating, reviewCount: c.reviewCount),
                    ],
                    const SizedBox(height: 2),
                    Text(
                      accountCategoryLabel(c.accountCategory),
                      style: const TextStyle(color: AppColors.silver500, fontSize: 11),
                    ),
                  ],
                ),
                trailing: Text(
                  tradeCategories.labelFor(c.primaryTradeCategory ?? ''),
                  style: const TextStyle(color: AppColors.gold400, fontSize: 12),
                ),
                onTap: () => _openCandidate(c.id),
              ),
            ),
          ),
        ],
      ),
    );
  }
}