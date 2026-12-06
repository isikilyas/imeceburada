import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/api_client.dart';
import '../../core/auth_store.dart';
import '../../core/constants.dart';
import '../../core/locale_store.dart';
import '../../theme/app_theme.dart';
import '../../widgets/app_dropdown.dart';
import '../../widgets/province_district_picker.dart';
import '../../widgets/trade_category_picker.dart';

/// "Yevmiye/Maaş Bilgisi Paylaş" (isLabor: true) veya "Malzeme Fiyatı Paylaş"
/// (isLabor: false) — web'deki wage-index/material-index sayfalarındaki
/// gönderim formunun mobil karşılığı, submissionType (Gerçekleşen/Teklif)
/// ayrımı dahil.
class SubmitPriceScreen extends StatefulWidget {
  final bool isLabor;
  const SubmitPriceScreen({super.key, required this.isLabor});

  @override
  State<SubmitPriceScreen> createState() => _SubmitPriceScreenState();
}

class _SubmitPriceScreenState extends State<SubmitPriceScreen> {
  String _tradeCategory = tradeFields.first.branches.first.professions.first.value;
  String _materialType = materialTypes.first.value;
  String _subjectType = 'INDIVIDUAL';
  String _equipmentType = equipmentTypes.first.value;
  String _city = turkishProvinces.first;
  String _district = '';
  String _experienceLevel = 'MID';
  String _period = 'DAILY';
  String _submissionType = 'ACTUAL';
  final _amountController = TextEditingController();
  final _teamSizeController = TextEditingController();
  final _phoneController = TextEditingController();

  bool _isSubmitting = false;
  String? _error;
  bool _done = false;
  bool _hasProfilePhone = true;

  @override
  void initState() {
    super.initState();
    if (widget.isLabor) _loadPhone();
  }

  Future<void> _loadPhone() async {
    try {
      final raw = await context.read<AuthStore>().authorizedGet('/users/me/profile');
      final phone = (raw as Map<String, dynamic>)['phone'] as String?;
      if (mounted) setState(() => _hasProfilePhone = phone != null && phone.isNotEmpty);
    } catch (_) {
      // Sessizce yoksay — telefon alanı en kötü ihtimalle gereksiz yere gösterilir.
    }
  }

  @override
  void dispose() {
    _amountController.dispose();
    _teamSizeController.dispose();
    _phoneController.dispose();
    super.dispose();
  }

  bool get _needsPhone => widget.isLabor && !_hasProfilePhone;

  Future<void> _submit() async {
    setState(() {
      _isSubmitting = true;
      _error = null;
      _done = false;
    });
    try {
      final amount = int.tryParse(_amountController.text.trim()) ?? 0;
      if (widget.isLabor) {
        final body = <String, dynamic>{
          'subjectType': _subjectType,
          'city': _city,
          if (_district.isNotEmpty) 'district': _district,
          'amount': amount,
          'period': _period,
          'submissionType': _submissionType,
          if (_needsPhone) 'phone': _phoneController.text.trim(),
        };
        if (_subjectType == 'EQUIPMENT') {
          body['equipmentType'] = _equipmentType;
        } else {
          body['tradeCategory'] = _tradeCategory;
          if (_subjectType == 'TEAM') {
            final teamSize = int.tryParse(_teamSizeController.text.trim());
            if (teamSize != null) body['teamSize'] = teamSize;
          }
          if (_subjectType == 'INDIVIDUAL') body['experienceLevel'] = _experienceLevel;
        }
        await context.read<AuthStore>().authorizedPost('/wage-index', body: body);
      } else {
        await context.read<AuthStore>().authorizedPost('/material-index', body: {
          'materialType': _materialType,
          'city': _city,
          if (_district.isNotEmpty) 'district': _district,
          'amount': amount,
          'submissionType': _submissionType,
        });
      }
      setState(() => _done = true);
      _amountController.clear();
      _teamSizeController.clear();
      _phoneController.clear();
    } on ApiException catch (e) {
      setState(() => _error = e.message);
    } catch (_) {
      setState(() => _error = context.read<LocaleStore>().t('marketIndex.submit.failed'));
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    final userRole = context.watch<AuthStore>().user?.role;
    final materialBlocked = !widget.isLabor && userRole != 'SUPPLIER';

    return Scaffold(
      appBar: AppBar(
          title: Text(widget.isLabor ? t('marketIndex.submit.laborTitle') : t('marketIndex.submit.materialTitle'))),
      body: materialBlocked
          ? Padding(
              padding: const EdgeInsets.all(16),
              child: Text(
                t('marketIndex.submit.materialSupplierOnly'),
                style: const TextStyle(color: AppColors.silver500),
              ),
            )
          : ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Container(
            padding: const EdgeInsets.all(12),
            margin: const EdgeInsets.only(bottom: 16),
            decoration: BoxDecoration(
              border: Border.all(color: AppColors.gold500.withValues(alpha: 0.3)),
              borderRadius: BorderRadius.circular(8),
              color: AppColors.ink800,
            ),
            child: Text(
              t('marketIndex.submit.notice'),
              style: const TextStyle(color: AppColors.silver400, fontSize: 12),
            ),
          ),
          if (widget.isLabor) ...[
            AppDropdown(
              label: t('marketIndex.submit.subjectTypeLabel'),
              value: _subjectType,
              options: wageSubjectTypes,
              onChanged: (v) => setState(() => _subjectType = v),
            ),
            if (_subjectType == 'EQUIPMENT')
              AppDropdown(
                label: t('marketIndex.submit.equipmentTypeLabel'),
                value: _equipmentType,
                options: equipmentTypes,
                onChanged: (v) => setState(() => _equipmentType = v),
              )
            else
              TradeCategoryPicker(value: _tradeCategory, onChanged: (v) => setState(() => _tradeCategory = v)),
          ] else
            AppDropdown(
              label: t('marketIndex.submit.materialLabel'),
              value: _materialType,
              options: materialTypes,
              onChanged: (v) => setState(() => _materialType = v),
            ),
          ProvinceDistrictPicker(
            city: _city,
            district: _district,
            allowEmptyDistrict: true,
            onCityChanged: (v) => setState(() {
              _city = v;
              _district = '';
            }),
            onDistrictChanged: (v) => setState(() => _district = v),
          ),
          if (widget.isLabor) ...[
            if (_subjectType == 'INDIVIDUAL')
              AppDropdown(
                label: t('marketIndex.submit.experienceLabel'),
                value: _experienceLevel,
                options: experienceLevels,
                onChanged: (v) => setState(() => _experienceLevel = v),
              ),
            if (_subjectType == 'TEAM')
              TextField(
                controller: _teamSizeController,
                keyboardType: TextInputType.number,
                decoration: InputDecoration(labelText: t('marketIndex.submit.teamSizeLabel')),
              ),
            if (_needsPhone)
              Padding(
                padding: const EdgeInsets.only(top: 12),
                child: TextField(
                  controller: _phoneController,
                  keyboardType: TextInputType.phone,
                  decoration: InputDecoration(labelText: t('marketIndex.submit.phoneLabel')),
                ),
              ),
            const SizedBox(height: 12),
            AppDropdown(
              label: t('marketIndex.submit.periodLabel'),
              value: _period,
              options: wagePeriods,
              onChanged: (v) => setState(() => _period = v),
            ),
          ],
          TextField(
            controller: _amountController,
            keyboardType: TextInputType.number,
            decoration: InputDecoration(labelText: t('marketIndex.submit.amountLabel')),
          ),
          const SizedBox(height: 12),
          AppDropdown(
            label: t('marketIndex.submit.typeLabel'),
            value: _submissionType,
            options: priceSubmissionTypes,
            onChanged: (v) => setState(() => _submissionType = v),
          ),
          if (_error != null) ...[
            const SizedBox(height: 8),
            Text(_error!, style: const TextStyle(color: AppColors.red400)),
          ],
          if (_done) ...[
            const SizedBox(height: 8),
            Text(t('marketIndex.submit.thanks'), style: const TextStyle(color: AppColors.green400)),
          ],
          const SizedBox(height: 20),
          ElevatedButton(
            onPressed: _isSubmitting ? null : _submit,
            child: Text(_isSubmitting ? t('marketIndex.submit.submitting') : t('marketIndex.submit.share')),
          ),
        ],
      ),
    );
  }
}