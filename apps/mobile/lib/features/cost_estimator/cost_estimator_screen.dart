import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/api_client.dart';
import '../../core/auth_store.dart';
import '../../core/constants.dart';
import '../../core/locale_store.dart';
import '../../theme/app_theme.dart';
import '../../widgets/app_dropdown.dart';

class _ResidentialUnitRow {
  String housingType;
  final TextEditingController areaController;
  _ResidentialUnitRow({required this.housingType, required String initialArea})
      : areaController = TextEditingController(text: initialArea);
}

class CostEstimatorScreen extends StatefulWidget {
  const CostEstimatorScreen({super.key});

  @override
  State<CostEstimatorScreen> createState() => _CostEstimatorScreenState();
}

class _CostEstimatorScreenState extends State<CostEstimatorScreen> {
  String _city = turkishProvinces.first;
  final List<_ResidentialUnitRow> _residentialUnits = [
    _ResidentialUnitRow(housingType: housingTypes[2].value, initialArea: '100'),
  ];
  final _commercialAreaController = TextEditingController(text: '0');
  final _commonAreaController = TextEditingController(text: '20');
  final _retainingWallAreaController = TextEditingController(text: '0');
  final _floorCountController = TextEditingController(text: '1');
  final _openParkingAreaController = TextEditingController(text: '0');
  final _closedParkingAreaController = TextEditingController(text: '0');
  bool _hasPool = false;

  bool _isSubmitting = false;
  String? _error;
  Map<String, dynamic>? _result;

  void _addUnitRow() {
    setState(() {
      _residentialUnits.add(_ResidentialUnitRow(housingType: housingTypes[0].value, initialArea: '50'));
    });
  }

  void _removeUnitRow(int index) {
    setState(() {
      _residentialUnits[index].areaController.dispose();
      _residentialUnits.removeAt(index);
    });
  }

  Future<void> _submit() async {
    final t = context.read<LocaleStore>().t;
    setState(() {
      _isSubmitting = true;
      _error = null;
    });
    try {
      final raw = await context.read<AuthStore>().authorizedPost('/cost-estimator', body: {
        'city': _city,
        'residentialUnits': _residentialUnits
            .map((row) => {
                  'housingType': row.housingType,
                  'area': num.tryParse(row.areaController.text.trim()) ?? 0,
                })
            .toList(),
        'commercialArea': num.tryParse(_commercialAreaController.text.trim()) ?? 0,
        'commonArea': num.tryParse(_commonAreaController.text.trim()) ?? 0,
        'retainingWallArea': num.tryParse(_retainingWallAreaController.text.trim()) ?? 0,
        'floorCount': num.tryParse(_floorCountController.text.trim()) ?? 1,
        'openParkingArea': num.tryParse(_openParkingAreaController.text.trim()) ?? 0,
        'closedParkingArea': num.tryParse(_closedParkingAreaController.text.trim()) ?? 0,
        'hasPool': _hasPool,
      });
      setState(() => _result = raw as Map<String, dynamic>);
    } on ApiException catch (e) {
      setState(() => _error = e.message);
    } catch (_) {
      setState(() => _error = t('costEstimator.submitFailed'));
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  @override
  void dispose() {
    for (final row in _residentialUnits) {
      row.areaController.dispose();
    }
    _commercialAreaController.dispose();
    _commonAreaController.dispose();
    _retainingWallAreaController.dispose();
    _floorCountController.dispose();
    _openParkingAreaController.dispose();
    _closedParkingAreaController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    final user = context.watch<AuthStore>().user;

    if (user?.role != 'COMPANY') {
      return Scaffold(
        appBar: AppBar(title: Text(t('costEstimator.title'))),
        body: Padding(
          padding: const EdgeInsets.all(24),
          child: Text(t('costEstimator.roleGuard'), style: const TextStyle(color: AppColors.silver500)),
        ),
      );
    }

    final result = _result;

    return Scaffold(
      appBar: AppBar(title: Text(t('costEstimator.title'))),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text(t('costEstimator.subheading'), style: const TextStyle(color: AppColors.silver500, fontSize: 13)),
          const SizedBox(height: 16),
          AppDropdown(
            label: t('costEstimator.cityLabel'),
            value: _city,
            options: turkishProvinces.map((p) => Option(p, p)).toList(),
            onChanged: (v) => setState(() => _city = v),
          ),
          const SizedBox(height: 12),
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              border: Border.all(color: AppColors.ink700),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(t('costEstimator.residentialUnitsHeading'),
                    style: const TextStyle(color: AppColors.silver300, fontWeight: FontWeight.w600, fontSize: 14)),
                const SizedBox(height: 8),
                for (int i = 0; i < _residentialUnits.length; i++)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 8),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.center,
                      children: [
                        Expanded(
                          flex: 3,
                          child: AppDropdown(
                            label: '',
                            value: _residentialUnits[i].housingType,
                            options: housingTypes,
                            onChanged: (v) => setState(() => _residentialUnits[i].housingType = v),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          flex: 2,
                          child: TextField(
                            controller: _residentialUnits[i].areaController,
                            keyboardType: TextInputType.number,
                            decoration: InputDecoration(hintText: t('costEstimator.areaPlaceholder')),
                          ),
                        ),
                        IconButton(
                          onPressed: _residentialUnits.length == 1 ? null : () => _removeUnitRow(i),
                          icon: const Icon(Icons.delete_outline, color: AppColors.red400),
                        ),
                      ],
                    ),
                  ),
                TextButton.icon(
                  onPressed: _addUnitRow,
                  icon: const Icon(Icons.add, color: AppColors.gold400),
                  label: Text(t('costEstimator.addUnitRow'), style: const TextStyle(color: AppColors.gold400)),
                ),
              ],
            ),
          ),
          const SizedBox(height: 4),
          TextField(
            controller: _commercialAreaController,
            keyboardType: TextInputType.number,
            decoration: InputDecoration(labelText: t('costEstimator.commercialAreaLabel')),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _commonAreaController,
            keyboardType: TextInputType.number,
            decoration: InputDecoration(labelText: t('costEstimator.commonAreaLabel')),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _retainingWallAreaController,
            keyboardType: TextInputType.number,
            decoration: InputDecoration(labelText: t('costEstimator.retainingWallAreaLabel')),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _floorCountController,
            keyboardType: TextInputType.number,
            decoration: InputDecoration(labelText: t('costEstimator.floorCountLabel')),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _openParkingAreaController,
            keyboardType: TextInputType.number,
            decoration: InputDecoration(labelText: t('costEstimator.openParkingAreaLabel')),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _closedParkingAreaController,
            keyboardType: TextInputType.number,
            decoration: InputDecoration(labelText: t('costEstimator.closedParkingAreaLabel')),
          ),
          const SizedBox(height: 8),
          CheckboxListTile(
            value: _hasPool,
            onChanged: (v) => setState(() => _hasPool = v ?? false),
            title: Text(t('costEstimator.hasPoolLabel'), style: const TextStyle(color: AppColors.silver300, fontSize: 14)),
            controlAffinity: ListTileControlAffinity.leading,
            contentPadding: EdgeInsets.zero,
          ),
          if (_error != null) ...[
            const SizedBox(height: 8),
            Text(_error!, style: const TextStyle(color: AppColors.red400, fontSize: 13)),
          ],
          const SizedBox(height: 8),
          ElevatedButton(
            onPressed: _isSubmitting ? null : _submit,
            child: Text(t('costEstimator.submitButton')),
          ),
          if (result != null) ...[
            const SizedBox(height: 20),
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: AppColors.ink900,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: AppColors.gold500.withValues(alpha: 0.3)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(t('costEstimator.resultHeading'),
                      style: const TextStyle(color: AppColors.gold400, fontWeight: FontWeight.bold, fontSize: 16)),
                  const SizedBox(height: 10),
                  _ResultRow(
                    label: t('costEstimator.costPerSqmLabel'),
                    value:
                        '${_formatTl(result['costPerSquareMeterMin'])} – ${_formatTl(result['costPerSquareMeterMax'])} ₺',
                  ),
                  _ResultRow(
                    label: t('costEstimator.totalCostLabel'),
                    value: '${_formatTl(result['totalCostMin'])} – ${_formatTl(result['totalCostMax'])} ₺',
                    emphasize: true,
                  ),
                  _ResultRow(
                    label: t('costEstimator.shareBreakdownLabel'),
                    value: '%${result['laborSharePercent']} / %${result['materialSharePercent']}',
                  ),
                  const SizedBox(height: 10),
                  Text(
                    result['usedLiveWageData'] == true
                        ? t('costEstimator.liveDataNote', vars: {
                            'sampleSize': '${result['liveWageSampleSize']}',
                            'average': '${result['liveWageAverage'] ?? 0}',
                          })
                        : t('costEstimator.baselineNote'),
                    style: const TextStyle(color: AppColors.silver500, fontSize: 12),
                  ),
                  const SizedBox(height: 6),
                  Text(t('costEstimator.disclaimer'), style: const TextStyle(color: AppColors.silver500, fontSize: 11)),
                ],
              ),
            ),
          ],
        ],
      ),
    );
  }
}

String _formatTl(dynamic value) {
  final n = (value as num?)?.round() ?? 0;
  final s = n.toString();
  final buffer = StringBuffer();
  for (int i = 0; i < s.length; i++) {
    if (i > 0 && (s.length - i) % 3 == 0) buffer.write('.');
    buffer.write(s[i]);
  }
  return buffer.toString();
}

class _ResultRow extends StatelessWidget {
  final String label;
  final String value;
  final bool emphasize;
  const _ResultRow({required this.label, required this.value, this.emphasize = false});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label, style: const TextStyle(color: AppColors.silver400, fontSize: 13)),
          Text(
            value,
            style: TextStyle(
              color: emphasize ? AppColors.gold400 : AppColors.silver300,
              fontWeight: emphasize ? FontWeight.bold : FontWeight.w600,
              fontSize: emphasize ? 17 : 14,
            ),
          ),
        ],
      ),
    );
  }
}
