import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/api_client.dart';
import '../../core/auth_store.dart';
import '../../core/constants.dart';
import '../../core/locale_store.dart';
import '../../theme/app_theme.dart';
import '../../widgets/company_name_warning.dart';
import '../../widgets/material_category_picker.dart';
import '../../widgets/password_field.dart';
import '../../widgets/province_district_picker.dart';
import '../../widgets/trade_category_picker.dart';

class RegisterScreen extends StatefulWidget {
  const RegisterScreen({super.key});

  @override
  State<RegisterScreen> createState() => _RegisterScreenState();
}

class _RegisterScreenState extends State<RegisterScreen> {
  AccountCategoryOption? _category;
  String _city = turkishProvinces.first;
  String _district = '';
  List<String> _supplyCategories = [];
  List<String> _subcontractorTradeCategories = [];

  final _emailController = TextEditingController();
  final _phoneController = TextEditingController();
  final _passwordController = TextEditingController();
  final _passwordConfirmController = TextEditingController();
  final _nameController = TextEditingController(); // ad soyad ya da şirket/firma adı
  final _descriptionController = TextEditingController();

  bool _isSubmitting = false;
  String? _error;

  void _selectCategory(AccountCategoryOption category) {
    setState(() {
      _category = category;
      _error = null;
    });
  }

  void _changeCategory() {
    setState(() {
      _category = null;
      _error = null;
    });
  }

  Future<void> _submit() async {
    final category = _category;
    if (category == null) return;
    if (category.legacyRole == 'SUBCONTRACTOR' && _subcontractorTradeCategories.isEmpty) {
      setState(() => _error = context.read<LocaleStore>().t('auth.subcontractorCategoryRequired'));
      return;
    }
    if (_passwordController.text != _passwordConfirmController.text) {
      setState(() => _error = context.read<LocaleStore>().t('auth.passwordMismatch'));
      return;
    }
    setState(() {
      _isSubmitting = true;
      _error = null;
    });
    try {
      final auth = context.read<AuthStore>();
      final email = _emailController.text.trim();
      final phone = _phoneController.text.trim();
      switch (category.legacyRole) {
        case 'CANDIDATE':
          await auth.registerCandidate(
            email: email,
            password: _passwordController.text,
            fullName: _nameController.text.trim(),
            city: _city,
            district: _district,
            phone: phone,
            accountCategory: category.value,
          );
          break;
        case 'COMPANY':
          await auth.registerCompany(
            email: email,
            password: _passwordController.text,
            companyName: _nameController.text.trim(),
            city: _city,
            district: _district,
            phone: phone,
            accountCategory: category.value,
          );
          break;
        case 'SUPPLIER':
          await auth.registerSupplier(
            email: email,
            password: _passwordController.text,
            companyName: _nameController.text.trim(),
            city: _city,
            district: _district,
            supplyCategories: _supplyCategories,
            phone: phone,
            accountCategory: category.value,
          );
          break;
        case 'SUBCONTRACTOR':
          await auth.registerSubcontractor(
            email: email,
            password: _passwordController.text,
            companyName: _nameController.text.trim(),
            city: _city,
            district: _district,
            tradeCategories: _subcontractorTradeCategories,
            description: _descriptionController.text.trim(),
            phone: phone,
            accountCategory: category.value,
          );
          break;
      }
      if (mounted) Navigator.of(context).popUntil((route) => route.isFirst);
    } on ApiException catch (e) {
      setState(() => _error = e.message);
    } catch (_) {
      setState(() => _error = context.read<LocaleStore>().t('auth.registerFailedGeneric'));
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    final category = _category;
    return Scaffold(
      appBar: AppBar(title: Text(t('auth.registerTitle'))),
      body: category == null ? _buildCategoryStep(t) : _buildDetailsStep(t, category),
    );
  }

  Widget _buildCategoryStep(String Function(String, {Map<String, String>? vars}) t) {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Text(t('auth.selectCategoryHeading'), style: Theme.of(context).textTheme.headlineSmall),
        const SizedBox(height: 4),
        Text(t('auth.selectCategoryHint'), style: const TextStyle(color: AppColors.silver500, fontSize: 12)),
        const SizedBox(height: 16),
        ...accountCategories.map((c) => _CategoryCard(category: c, onTap: () => _selectCategory(c))),
      ],
    );
  }

  Widget _buildDetailsStep(String Function(String, {Map<String, String>? vars}) t, AccountCategoryOption category) {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        TextButton(
          onPressed: _changeCategory,
          style: TextButton.styleFrom(padding: EdgeInsets.zero, alignment: Alignment.centerLeft),
          child: Text(t('auth.changeCategoryButton'), style: const TextStyle(color: AppColors.silver500, fontSize: 12)),
        ),
        const SizedBox(height: 4),
        Text('${category.icon} ${category.label}', style: const TextStyle(color: AppColors.silver500, fontSize: 12)),
        const SizedBox(height: 16),
        if (category.legacyRole == 'CANDIDATE') ...[
          TextField(
            controller: _nameController,
            decoration: InputDecoration(labelText: t('auth.fullNameLabel')),
          ),
        ] else ...[
          TextField(
            controller: _nameController,
            onChanged: (_) => setState(() {}),
            decoration: InputDecoration(
              labelText: category.value == 'BIREYSEL_IS_VEREN' ? t('company.dashboard.nameLabelIndividual') : t('auth.companyNameLabel'),
            ),
          ),
          CompanyNameWarning(name: _nameController.text),
        ],
        const SizedBox(height: 12),
        if (category.legacyRole == 'SUPPLIER') ...[
          Text(
            t('auth.supplierInfoText'),
            style: const TextStyle(color: AppColors.silver500, fontSize: 12),
          ),
          const SizedBox(height: 8),
          MaterialCategoryMultiPicker(
            values: _supplyCategories,
            onChanged: (v) => setState(() => _supplyCategories = v),
          ),
        ],
        if (category.legacyRole == 'SUBCONTRACTOR') ...[
          Text(
            t('auth.subcontractorInfoText'),
            style: const TextStyle(color: AppColors.silver500, fontSize: 12),
          ),
          const SizedBox(height: 8),
          TradeCategoryMultiPicker(
            key: ValueKey(category.value),
            values: _subcontractorTradeCategories,
            allowedFieldLabels: accountCategoryTradeFields[category.value],
            onChanged: (v) => setState(() => _subcontractorTradeCategories = v),
          ),
          TextField(
            controller: _descriptionController,
            maxLines: 2,
            decoration: InputDecoration(labelText: t('auth.descriptionOptionalLabel')),
          ),
          const SizedBox(height: 12),
        ],
        ProvinceDistrictPicker(
          city: _city,
          district: _district,
          onCityChanged: (v) => setState(() => _city = v),
          onDistrictChanged: (v) => setState(() => _district = v),
        ),
        const SizedBox(height: 12),
        TextField(
          controller: _emailController,
          keyboardType: TextInputType.emailAddress,
          decoration: InputDecoration(labelText: t('auth.emailLabel')),
        ),
        const SizedBox(height: 12),
        TextField(
          controller: _phoneController,
          keyboardType: TextInputType.phone,
          decoration: InputDecoration(labelText: t('auth.phoneLabel')),
        ),
        const SizedBox(height: 4),
        Text(
          t('auth.phoneMarketIntegrityHint'),
          style: const TextStyle(color: AppColors.silver500, fontSize: 12),
        ),
        const SizedBox(height: 12),
        PasswordField(controller: _passwordController, labelText: t('auth.passwordMinLabel')),
        const SizedBox(height: 12),
        PasswordField(controller: _passwordConfirmController, labelText: t('auth.passwordConfirmLabel')),
        if (_error != null) ...[
          const SizedBox(height: 12),
          Text(_error!, style: const TextStyle(color: AppColors.red400)),
        ],
        const SizedBox(height: 20),
        ElevatedButton(
          onPressed: _isSubmitting ? null : _submit,
          child: Text(_isSubmitting ? t('auth.registerSubmitting') : t('auth.registerButton')),
        ),
      ],
    );
  }
}

class _CategoryCard extends StatelessWidget {
  final AccountCategoryOption category;
  final VoidCallback onTap;

  const _CategoryCard({required this.category, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Material(
        color: AppColors.ink900,
        borderRadius: BorderRadius.circular(8),
        child: InkWell(
          borderRadius: BorderRadius.circular(8),
          onTap: onTap,
          child: Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(8),
              border: Border.all(color: AppColors.ink700),
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(category.icon, style: const TextStyle(fontSize: 20)),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        category.label,
                        style: const TextStyle(color: AppColors.silver300, fontWeight: FontWeight.w600, fontSize: 14),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        category.description,
                        style: const TextStyle(color: AppColors.silver500, fontSize: 12),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
