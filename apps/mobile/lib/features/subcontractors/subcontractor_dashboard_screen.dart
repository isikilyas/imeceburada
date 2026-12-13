import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/api_client.dart';
import '../../core/auth_store.dart';
import '../../core/constants.dart';
import '../../core/locale_store.dart';
import '../../models/subcontractor.dart';
import '../../theme/app_theme.dart';
import '../../widgets/account_category_badge.dart';
import '../../widgets/account_security_sections.dart';
import '../../widgets/company_name_warning.dart';
import '../../widgets/photo_uploader.dart';
import '../../widgets/portfolio_section.dart';
import '../../widgets/province_district_picker.dart';
import '../../widgets/trade_category_picker.dart';
import '../jobs/company_jobs_screen.dart';
import '../membership/membership_screen.dart';

class SubcontractorDashboardScreen extends StatefulWidget {
  const SubcontractorDashboardScreen({super.key});

  @override
  State<SubcontractorDashboardScreen> createState() => _SubcontractorDashboardScreenState();
}

class _SubcontractorDashboardScreenState extends State<SubcontractorDashboardScreen> {
  bool _isLoading = true;
  String? _loadError;

  String? _logoUrl;
  String _accountCategory = accountCategories.first.value;
  final _companyNameController = TextEditingController();
  final _descriptionController = TextEditingController();
  String _city = turkishProvinces.first;
  String _district = '';
  List<String> _tradeCategories = [tradeFields.first.branches.first.professions.first.value];
  bool _isPublic = true;
  bool _phoneVisible = false;
  final _serviceRadiusController = TextEditingController();
  bool _notifyByEmail = true;

  bool _isSaving = false;
  String? _saveError;
  bool _saved = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _companyNameController.dispose();
    _descriptionController.dispose();
    _serviceRadiusController.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() {
      _isLoading = true;
      _loadError = null;
    });
    try {
      final raw = await context.read<AuthStore>().authorizedGet('/users/me/profile');
      final profile = SubcontractorProfile.fromJson(raw as Map<String, dynamic>);
      setState(() {
        _logoUrl = profile.logoUrl;
        _accountCategory = profile.accountCategory;
        _companyNameController.text = profile.companyName;
        _city = profile.city;
        _district = profile.district ?? '';
        _tradeCategories = profile.tradeCategories.isNotEmpty ? profile.tradeCategories : _tradeCategories;
        _descriptionController.text = profile.description ?? '';
        _isPublic = profile.isPublic;
        _phoneVisible = profile.phoneVisible;
        _serviceRadiusController.text = profile.serviceRadiusKm?.toString() ?? '';
        _notifyByEmail = profile.notifyByEmail;
      });
    } on ApiException catch (e) {
      setState(() => _loadError = e.message);
    } catch (_) {
      setState(() => _loadError = context.read<LocaleStore>().t('subcontractors.dashboard.loadError'));
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _save() async {
    final t = context.read<LocaleStore>().t;
    if (_tradeCategories.isEmpty) {
      setState(() => _saveError = t('subcontractors.dashboard.tradeRequiredError'));
      return;
    }
    setState(() {
      _isSaving = true;
      _saveError = null;
      _saved = false;
    });
    try {
      await context.read<AuthStore>().authorizedPatch('/users/me/profile/subcontractor', body: {
        'companyName': _companyNameController.text.trim(),
        'city': _city,
        if (_district.isNotEmpty) 'district': _district,
        'tradeCategories': _tradeCategories,
        'description': _descriptionController.text.trim(),
        'isPublic': _isPublic,
        'phoneVisible': _phoneVisible,
        if (_serviceRadiusController.text.trim().isNotEmpty)
          'serviceRadiusKm': int.tryParse(_serviceRadiusController.text.trim()),
        'notifyByEmail': _notifyByEmail,
      });
      setState(() => _saved = true);
    } on ApiException catch (e) {
      setState(() => _saveError = e.message);
    } catch (_) {
      setState(() => _saveError = t('subcontractors.dashboard.saveError'));
    } finally {
      if (mounted) setState(() => _isSaving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    return Scaffold(
      appBar: AppBar(
        title: Text(t('subcontractors.dashboard.title')),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).push(
              MaterialPageRoute(
                builder: (_) => const CompanyJobsScreen(listingTypeOptions: subcontractorListingIntents),
              ),
            ),
            child: Text(t('subcontractors.dashboard.myJobsButton')),
          ),
          TextButton(
            onPressed: () =>
                Navigator.of(context).push(MaterialPageRoute(builder: (_) => const MembershipScreen())),
            child: Text(t('subcontractors.dashboard.membership')),
          ),
        ],
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator(color: AppColors.gold500))
          : _loadError != null
              ? Center(child: Text(_loadError!, style: const TextStyle(color: AppColors.red400)))
              : ListView(
                  padding: const EdgeInsets.all(16),
                  children: [
                    AccountCategoryBadge(category: _accountCategory),
                    Padding(
                      padding: const EdgeInsets.only(bottom: 12),
                      child: Text(
                        t('subcontractors.dashboard.hint'),
                        style: const TextStyle(color: AppColors.silver500, fontSize: 12),
                      ),
                    ),
                    PhotoUploader(
                      photoUrl: _logoUrl,
                      uploadPath: '/users/me/company-logo',
                      fieldName: 'logo',
                      onChanged: (url) => setState(() => _logoUrl = url),
                    ),
                    TextField(
                      controller: _companyNameController,
                      onChanged: (_) => setState(() {}),
                      decoration: InputDecoration(labelText: t('subcontractors.dashboard.companyNameLabel')),
                    ),
                    CompanyNameWarning(name: _companyNameController.text),
                    const SizedBox(height: 12),
                    TradeCategoryMultiPicker(
                      values: _tradeCategories,
                      onChanged: (v) => setState(() => _tradeCategories = v),
                    ),
                    ProvinceDistrictPicker(
                      city: _city,
                      district: _district,
                      onCityChanged: (v) => setState(() => _city = v),
                      onDistrictChanged: (v) => setState(() => _district = v),
                      allowEmptyDistrict: true,
                    ),
                    TextField(
                      controller: _serviceRadiusController,
                      keyboardType: TextInputType.number,
                      decoration: InputDecoration(
                        labelText: t('subcontractors.dashboard.serviceRadiusLabel'),
                        hintText: '50',
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      t('subcontractors.dashboard.serviceRadiusHint'),
                      style: const TextStyle(color: AppColors.silver500, fontSize: 12),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      controller: _descriptionController,
                      maxLines: 3,
                      decoration: InputDecoration(labelText: t('subcontractors.dashboard.descriptionLabel')),
                    ),
                    const SizedBox(height: 14),
                    CheckboxListTile(
                      value: _isPublic,
                      onChanged: (v) => setState(() => _isPublic = v ?? true),
                      title: Text(
                        t('subcontractors.dashboard.publicToggleLabel'),
                        style: const TextStyle(color: AppColors.silver300, fontSize: 14),
                      ),
                      controlAffinity: ListTileControlAffinity.leading,
                      contentPadding: EdgeInsets.zero,
                      activeColor: AppColors.gold500,
                    ),
                    CheckboxListTile(
                      value: _phoneVisible,
                      onChanged: (v) => setState(() => _phoneVisible = v ?? false),
                      title: Text(
                        t('subcontractors.dashboard.phoneVisibleLabel'),
                        style: const TextStyle(color: AppColors.silver300, fontSize: 14),
                      ),
                      subtitle: Text(
                        t('subcontractors.dashboard.phoneVisibleHint'),
                        style: const TextStyle(color: AppColors.silver500, fontSize: 12),
                      ),
                      controlAffinity: ListTileControlAffinity.leading,
                      contentPadding: EdgeInsets.zero,
                      activeColor: AppColors.gold500,
                    ),
                    CheckboxListTile(
                      value: _notifyByEmail,
                      onChanged: (v) => setState(() => _notifyByEmail = v ?? true),
                      title: Text(
                        t('subcontractors.dashboard.notifyByEmailLabel'),
                        style: const TextStyle(color: AppColors.silver300, fontSize: 14),
                      ),
                      subtitle: Text(
                        t('subcontractors.dashboard.notifyByEmailHint'),
                        style: const TextStyle(color: AppColors.silver500, fontSize: 12),
                      ),
                      controlAffinity: ListTileControlAffinity.leading,
                      contentPadding: EdgeInsets.zero,
                      activeColor: AppColors.gold500,
                    ),
                    if (_saveError != null) ...[
                      const SizedBox(height: 8),
                      Text(_saveError!, style: const TextStyle(color: AppColors.red400)),
                    ],
                    if (_saved) ...[
                      const SizedBox(height: 8),
                      Text(t('subcontractors.dashboard.saved'), style: const TextStyle(color: AppColors.green400)),
                    ],
                    const SizedBox(height: 20),
                    ElevatedButton(
                      onPressed: _isSaving ? null : _save,
                      child: Text(_isSaving ? t('subcontractors.dashboard.saving') : t('subcontractors.dashboard.save')),
                    ),
                    const Divider(height: 32, color: AppColors.ink800),
                    const PortfolioSection(maxItems: 5),
                    const SizedBox(height: 16),
                    const ChangePasswordSection(),
                    const SizedBox(height: 16),
                    const ChangeEmailSection(),
                    const SizedBox(height: 16),
                    const LogoutAllSection(),
                  ],
                ),
    );
  }
}