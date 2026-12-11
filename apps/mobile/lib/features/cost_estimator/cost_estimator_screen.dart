import 'dart:async';
import 'package:flutter/material.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:printing/printing.dart';
import 'package:provider/provider.dart';
import '../../core/api_client.dart';
import '../../core/auth_store.dart';
import '../../core/constants.dart';
import '../../core/locale_store.dart';
import '../../theme/app_theme.dart';
import '../../widgets/app_dropdown.dart';
import 'cost_estimate_archive_screen.dart';

const _debounceDuration = Duration(milliseconds: 500);

class CostEstimatorScreen extends StatefulWidget {
  final String? estimateId;
  const CostEstimatorScreen({super.key, this.estimateId});

  @override
  State<CostEstimatorScreen> createState() => _CostEstimatorScreenState();
}

const _constructionScopes = ['ROUGH', 'FINISHING', 'BOTH'];

String _scopeLabelKey(String scope) {
  switch (scope) {
    case 'ROUGH':
      return 'Rough';
    case 'FINISHING':
      return 'Finishing';
    default:
      return 'Both';
  }
}

const _projectTypes = ['APARTMENT', 'VILLA', 'DETACHED_HOUSE', 'COMMERCIAL'];

String _projectTypeLabelKey(String type) {
  switch (type) {
    case 'VILLA':
      return 'Villa';
    case 'DETACHED_HOUSE':
      return 'DetachedHouse';
    case 'COMMERCIAL':
      return 'Commercial';
    default:
      return 'Apartment';
  }
}

const _commercialTypes = ['SHOP', 'OFFICE', 'WAREHOUSE', 'FACTORY', 'OTHER'];

String _commercialTypeLabelKey(String type) {
  switch (type) {
    case 'OFFICE':
      return 'Office';
    case 'WAREHOUSE':
      return 'Warehouse';
    case 'FACTORY':
      return 'Factory';
    case 'OTHER':
      return 'Other';
    default:
      return 'Shop';
  }
}

class _CostEstimatorScreenState extends State<CostEstimatorScreen> {
  final _projectNameController = TextEditingController();
  String? _estimateId;
  bool _isSaving = false;
  String? _saveError;
  String _city = turkishProvinces.first;
  String _constructionScope = 'BOTH';
  String _projectType = 'APARTMENT';
  String _commercialType = 'SHOP';
  final _blockCountController = TextEditingController();
  final _landAreaController = TextEditingController();
  final _footprintAreaController = TextEditingController();
  final _basementFloorCountController = TextEditingController();
  final _residentialAreaController = TextEditingController();
  final _commercialAreaController = TextEditingController();
  final _commonAreaController = TextEditingController();
  final _retainingWallAreaController = TextEditingController();
  final _poolAreaController = TextEditingController();

  Timer? _debounceTimer;
  int _requestId = 0;
  bool _isCalculating = false;
  String? _error;
  Map<String, dynamic>? _result;

  @override
  void initState() {
    super.initState();
    _estimateId = widget.estimateId;
    if (_estimateId != null) _loadEstimate(_estimateId!);
  }

  Future<void> _loadEstimate(String id) async {
    try {
      final raw = await context.read<AuthStore>().authorizedGet('/cost-estimator/estimates/$id');
      final estimate = raw as Map<String, dynamic>;
      final input = estimate['input'] as Map<String, dynamic>;
      setState(() {
        _projectNameController.text = estimate['projectName'] as String;
        _city = input['city'] as String;
        _constructionScope = input['constructionScope'] as String;
        _projectType = input['projectType'] as String;
        _commercialType = input['commercialType'] as String;
        _blockCountController.text = _fieldText(input['blockCount']);
        _landAreaController.text = _fieldText(input['landArea']);
        _footprintAreaController.text = _fieldText(input['footprintArea']);
        _basementFloorCountController.text = _fieldText(input['basementFloorCount']);
        _residentialAreaController.text = _fieldText(input['residentialArea']);
        _commercialAreaController.text = _fieldText(input['commercialArea']);
        _commonAreaController.text = _fieldText(input['commonArea']);
        _retainingWallAreaController.text = _fieldText(input['retainingWallArea']);
        _poolAreaController.text = _fieldText(input['poolArea']);
      });
      _scheduleCalculate();
    } catch (err) {
      // form boş kalır, kullanıcı baştan girebilir — ama neden boş kaldığını bilmeli
      if (!mounted) return;
      final t = context.read<LocaleStore>().t;
      final message = err is ApiException ? err.message : t('costEstimator.saveFailed');
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(message)));
    }
  }

  String _fieldText(dynamic value) {
    final n = value as num? ?? 0;
    return n == 0 ? '' : '$n';
  }

  num get _totalAreaEntered =>
      (num.tryParse(_residentialAreaController.text.trim()) ?? 0) +
      (num.tryParse(_commercialAreaController.text.trim()) ?? 0) +
      (num.tryParse(_commonAreaController.text.trim()) ?? 0) +
      (num.tryParse(_retainingWallAreaController.text.trim()) ?? 0) +
      (num.tryParse(_poolAreaController.text.trim()) ?? 0);

  void _scheduleCalculate() {
    _debounceTimer?.cancel();

    if (_totalAreaEntered <= 0) {
      setState(() {
        _result = null;
        _error = null;
        _isCalculating = false;
      });
      return;
    }

    setState(() => _isCalculating = true);
    final requestId = ++_requestId;

    _debounceTimer = Timer(_debounceDuration, () async {
      final t = context.read<LocaleStore>().t;
      try {
        final raw = await context.read<AuthStore>().authorizedPost('/cost-estimator', body: {
          'city': _city,
          'constructionScope': _constructionScope,
          'projectType': _projectType,
          'commercialType': _commercialType,
          'blockCount': num.tryParse(_blockCountController.text.trim()) ?? 0,
          'landArea': num.tryParse(_landAreaController.text.trim()) ?? 0,
          'footprintArea': num.tryParse(_footprintAreaController.text.trim()) ?? 0,
          'basementFloorCount': num.tryParse(_basementFloorCountController.text.trim()) ?? 0,
          'residentialArea': num.tryParse(_residentialAreaController.text.trim()) ?? 0,
          'commercialArea': num.tryParse(_commercialAreaController.text.trim()) ?? 0,
          'commonArea': num.tryParse(_commonAreaController.text.trim()) ?? 0,
          'retainingWallArea': num.tryParse(_retainingWallAreaController.text.trim()) ?? 0,
          'poolArea': num.tryParse(_poolAreaController.text.trim()) ?? 0,
        });
        if (!mounted || requestId != _requestId) return;
        setState(() {
          _result = raw as Map<String, dynamic>;
          _error = null;
          _isCalculating = false;
        });
      } on ApiException catch (e) {
        if (!mounted || requestId != _requestId) return;
        setState(() {
          _error = e.message;
          _isCalculating = false;
        });
      } catch (_) {
        if (!mounted || requestId != _requestId) return;
        setState(() {
          _error = t('costEstimator.submitFailed');
          _isCalculating = false;
        });
      }
    });
  }

  Future<pw.Document?> _buildPdfDoc(String Function(String, {Map<String, String>? vars}) t) async {
    final result = _result;
    if (result == null) return null;

    final enteredInfoRows = <List<String>>[
      [t('costEstimator.cityLabel'), '${result['city']}'],
      [t('costEstimator.constructionScopeLabel'), t('costEstimator.constructionScope${_scopeLabelKey(result['constructionScope'] as String)}')],
      [t('costEstimator.projectTypeLabel'), t('costEstimator.projectType${_projectTypeLabelKey(result['projectType'] as String)}')],
      if (result['projectType'] == 'COMMERCIAL')
        [t('costEstimator.commercialTypeLabel'), t('costEstimator.commercialType${_commercialTypeLabelKey(result['commercialType'] as String)}')],
      if ((result['blockCount'] as num? ?? 0) > 0) [t('costEstimator.blockCountLabel'), '${result['blockCount']}'],
      if ((result['landArea'] as num? ?? 0) > 0) [t('costEstimator.landAreaLabel'), '${_formatTl(result['landArea'])} m²'],
      if ((result['footprintArea'] as num? ?? 0) > 0) [t('costEstimator.footprintAreaLabel'), '${_formatTl(result['footprintArea'])} m²'],
      if ((result['basementFloorCount'] as num? ?? 0) > 0)
        [t('costEstimator.basementFloorCountLabel'), '${result['basementFloorCount']}'],
      if ((result['residentialArea'] as num? ?? 0) > 0)
        [t('costEstimator.residentialAreaLabel'), '${_formatTl(result['residentialArea'])} m²'],
      if ((result['commercialArea'] as num? ?? 0) > 0)
        [t('costEstimator.commercialAreaLabel'), '${_formatTl(result['commercialArea'])} m²'],
      if ((result['commonArea'] as num? ?? 0) > 0) [t('costEstimator.commonAreaLabel'), '${_formatTl(result['commonArea'])} m²'],
      if ((result['retainingWallArea'] as num? ?? 0) > 0)
        [t('costEstimator.retainingWallAreaLabel'), '${_formatTl(result['retainingWallArea'])} m²'],
      if ((result['poolArea'] as num? ?? 0) > 0) [t('costEstimator.poolAreaLabel'), '${_formatTl(result['poolArea'])} m²'],
    ];

    final rows = <List<String>>[
      [t('costEstimator.totalAreaLabel'), '${_formatTl(result['totalArea'])} m²'],
      [t('costEstimator.averageUnitPriceLabel'), '${_formatTl(result['averageUnitPrice'])} ₺/m²'],
      [t('costEstimator.totalCostLabel'), '${_formatTl(result['totalCostMin'])} – ${_formatTl(result['totalCostMax'])} ₺'],
      [
        t('costEstimator.laborMaterialShareLabel'),
        t('costEstimator.laborMaterialShareValue', vars: {
          'labor': '${result['laborSharePercent']}',
          'material': '${result['materialSharePercent']}',
        }),
      ],
      if ((result['steelTons'] as num? ?? 0) > 0)
        [t('costEstimator.steelEstimateLabel'), '${result['steelTons']} ton · ${_formatTl(result['steelCost'])} ₺'],
      if ((result['concreteVolume'] as num? ?? 0) > 0)
        [t('costEstimator.concreteEstimateLabel'), '${result['concreteVolume']} m³ · ${_formatTl(result['concreteCost'])} ₺'],
      if ((result['excavationCost'] as num? ?? 0) > 0)
        [t('costEstimator.excavationEstimateLabel'), '${result['excavationVolume']} m³ · ${_formatTl(result['excavationCost'])} ₺'],
      if ((result['landscapingCost'] as num? ?? 0) > 0)
        [
          t('costEstimator.landscapingEstimateLabel'),
          '${result['openLandArea']} m² · ${_formatTl(result['landscapingCost'])} ₺',
        ],
      [t('costEstimator.inflationScenarioLabel'), '${_formatTl(result['inflationScenarioCost'])} ₺'],
    ];

    final projectName = _projectNameController.text.trim();
    final doc = pw.Document();
    doc.addPage(
      pw.Page(
        build: (context) => pw.Column(
          crossAxisAlignment: pw.CrossAxisAlignment.start,
          children: [
            if (projectName.isNotEmpty) ...[
              pw.Text(projectName, style: const pw.TextStyle(fontSize: 18, fontWeight: pw.FontWeight.bold)),
              pw.SizedBox(height: 4),
            ],
            pw.Text(t('costEstimator.resultHeading'), style: const pw.TextStyle(fontSize: 14, fontWeight: pw.FontWeight.bold)),
            pw.SizedBox(height: 12),
            pw.Text(t('costEstimator.enteredInfoHeading'), style: const pw.TextStyle(fontSize: 13, fontWeight: pw.FontWeight.bold)),
            ...enteredInfoRows.map(
              (row) => pw.Padding(
                padding: const pw.EdgeInsets.symmetric(vertical: 2),
                child: pw.Row(
                  mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
                  children: [pw.Text(row[0], style: const pw.TextStyle(fontSize: 11)), pw.Text(row[1], style: const pw.TextStyle(fontSize: 11))],
                ),
              ),
            ),
            pw.SizedBox(height: 12),
            ...rows.map(
              (row) => pw.Padding(
                padding: const pw.EdgeInsets.symmetric(vertical: 3),
                child: pw.Row(
                  mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
                  children: [pw.Text(row[0]), pw.Text(row[1], style: const pw.TextStyle(fontWeight: pw.FontWeight.bold))],
                ),
              ),
            ),
            pw.SizedBox(height: 12),
            pw.Text(t('costEstimator.disclaimer'), style: const pw.TextStyle(fontSize: 9)),
          ],
        ),
      ),
    );

    return doc;
  }

  Future<void> _printResult(String Function(String, {Map<String, String>? vars}) t) async {
    final doc = await _buildPdfDoc(t);
    if (doc == null) return;
    await Printing.layoutPdf(onLayout: (_) => doc.save());
  }

  Future<void> _shareResult(String Function(String, {Map<String, String>? vars}) t) async {
    final doc = await _buildPdfDoc(t);
    if (doc == null) return;
    final bytes = await doc.save();
    final name = _projectNameController.text.trim().replaceAll(RegExp(r'\s+'), '-');
    await Printing.sharePdf(bytes: bytes, filename: '${name.isEmpty ? 'maliyet-hesabi' : name}.pdf');
  }

  Future<void> _saveEstimate(String Function(String, {Map<String, String>? vars}) t) async {
    if (_projectNameController.text.trim().length < 2 || _result == null) {
      setState(() => _saveError = t('costEstimator.projectNameRequired'));
      return;
    }
    setState(() {
      _saveError = null;
      _isSaving = true;
    });
    final body = {
      'projectName': _projectNameController.text.trim(),
      'city': _city,
      'constructionScope': _constructionScope,
      'projectType': _projectType,
      'commercialType': _commercialType,
      'blockCount': num.tryParse(_blockCountController.text.trim()) ?? 0,
      'landArea': num.tryParse(_landAreaController.text.trim()) ?? 0,
      'footprintArea': num.tryParse(_footprintAreaController.text.trim()) ?? 0,
      'basementFloorCount': num.tryParse(_basementFloorCountController.text.trim()) ?? 0,
      'residentialArea': num.tryParse(_residentialAreaController.text.trim()) ?? 0,
      'commercialArea': num.tryParse(_commercialAreaController.text.trim()) ?? 0,
      'commonArea': num.tryParse(_commonAreaController.text.trim()) ?? 0,
      'retainingWallArea': num.tryParse(_retainingWallAreaController.text.trim()) ?? 0,
      'poolArea': num.tryParse(_poolAreaController.text.trim()) ?? 0,
    };
    try {
      final auth = context.read<AuthStore>();
      if (_estimateId != null) {
        await auth.authorizedPut('/cost-estimator/estimates/$_estimateId', body: body);
      } else {
        await auth.authorizedPost('/cost-estimator/estimates', body: body);
      }
      if (!mounted) return;
      Navigator.of(context).pushReplacement(MaterialPageRoute(builder: (_) => const CostEstimateArchiveScreen()));
    } on ApiException catch (e) {
      setState(() => _saveError = e.message);
    } catch (_) {
      setState(() => _saveError = t('costEstimator.saveFailed'));
    } finally {
      if (mounted) setState(() => _isSaving = false);
    }
  }

  @override
  void dispose() {
    _debounceTimer?.cancel();
    _projectNameController.dispose();
    _blockCountController.dispose();
    _landAreaController.dispose();
    _footprintAreaController.dispose();
    _basementFloorCountController.dispose();
    _residentialAreaController.dispose();
    _commercialAreaController.dispose();
    _commonAreaController.dispose();
    _retainingWallAreaController.dispose();
    _poolAreaController.dispose();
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
      appBar: AppBar(
        title: Text(t('costEstimator.title')),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const CostEstimateArchiveScreen())),
            child: Text(t('costEstimator.archiveLink')),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text(t('costEstimator.subheading'), style: const TextStyle(color: AppColors.silver500, fontSize: 13)),
          const SizedBox(height: 16),
          TextField(
            controller: _projectNameController,
            decoration: InputDecoration(labelText: t('costEstimator.projectNameLabel')),
          ),
          const SizedBox(height: 12),
          AppDropdown(
            label: t('costEstimator.cityLabel'),
            value: _city,
            options: turkishProvinces.map((p) => Option(p, p)).toList(),
            onChanged: (v) {
              setState(() => _city = v);
              _scheduleCalculate();
            },
          ),
          AppDropdown(
            label: t('costEstimator.constructionScopeLabel'),
            value: _constructionScope,
            options: _constructionScopes
                .map((s) => Option(s, t('costEstimator.constructionScope${_scopeLabelKey(s)}')))
                .toList(),
            onChanged: (v) {
              setState(() => _constructionScope = v);
              _scheduleCalculate();
            },
          ),
          AppDropdown(
            label: t('costEstimator.projectTypeLabel'),
            value: _projectType,
            options: _projectTypes.map((s) => Option(s, t('costEstimator.projectType${_projectTypeLabelKey(s)}'))).toList(),
            onChanged: (v) {
              setState(() => _projectType = v);
              _scheduleCalculate();
            },
          ),
          if (_projectType == 'COMMERCIAL')
            AppDropdown(
              label: t('costEstimator.commercialTypeLabel'),
              value: _commercialType,
              options: _commercialTypes.map((s) => Option(s, t('costEstimator.commercialType${_commercialTypeLabelKey(s)}'))).toList(),
              onChanged: (v) {
                setState(() => _commercialType = v);
                _scheduleCalculate();
              },
            ),
          _AreaRow(
            label: t('costEstimator.blockCountLabel'),
            controller: _blockCountController,
            cost: result?['blockCost'] as num?,
            onChanged: _scheduleCalculate,
          ),
          Padding(
            padding: const EdgeInsets.only(bottom: 4),
            child: Text(t('costEstimator.blockCountNote'), style: const TextStyle(color: AppColors.silver500, fontSize: 11)),
          ),
          _AreaRow(
            label: t('costEstimator.landAreaLabel'),
            controller: _landAreaController,
            cost: null,
            onChanged: _scheduleCalculate,
          ),
          Padding(
            padding: const EdgeInsets.only(bottom: 4),
            child: Text(t('costEstimator.landAreaNote'), style: const TextStyle(color: AppColors.silver500, fontSize: 11)),
          ),
          _AreaRow(
            label: t('costEstimator.footprintAreaLabel'),
            controller: _footprintAreaController,
            cost: result?['excavationCost'] as num?,
            onChanged: _scheduleCalculate,
          ),
          Padding(
            padding: const EdgeInsets.only(bottom: 4),
            child: Text(t('costEstimator.footprintAreaNote'), style: const TextStyle(color: AppColors.silver500, fontSize: 11)),
          ),
          if ((num.tryParse(_footprintAreaController.text.trim()) ?? 0) > 0 &&
              (num.tryParse(_landAreaController.text.trim()) ?? 0) > 0 &&
              (num.tryParse(_footprintAreaController.text.trim()) ?? 0) >
                  (num.tryParse(_landAreaController.text.trim()) ?? 0))
            Padding(
              padding: const EdgeInsets.only(bottom: 4),
              child: Text(t('costEstimator.footprintExceedsLandWarning'),
                  style: const TextStyle(color: Color(0xFFFBBF24), fontSize: 11)),
            ),
          _AreaRow(
            label: t('costEstimator.basementFloorCountLabel'),
            controller: _basementFloorCountController,
            cost: null,
            onChanged: _scheduleCalculate,
          ),
          Padding(
            padding: const EdgeInsets.only(bottom: 4),
            child: Text(t('costEstimator.basementFloorCountNote'), style: const TextStyle(color: AppColors.silver500, fontSize: 11)),
          ),
          if (_totalAreaEntered <= 0)
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: Text(t('costEstimator.buildingAreaRequiredNote'),
                  style: const TextStyle(color: AppColors.silver500, fontSize: 11)),
            ),
          _AreaRow(
            label: t('costEstimator.residentialAreaLabel'),
            controller: _residentialAreaController,
            cost: result?['residentialCost'] as num?,
            onChanged: _scheduleCalculate,
          ),
          _AreaRow(
            label: t('costEstimator.commercialAreaLabel'),
            controller: _commercialAreaController,
            cost: result?['commercialCost'] as num?,
            onChanged: _scheduleCalculate,
          ),
          _AreaRow(
            label: t('costEstimator.commonAreaLabel'),
            controller: _commonAreaController,
            cost: result?['commonAreaCost'] as num?,
            onChanged: _scheduleCalculate,
          ),
          _AreaRow(
            label: t('costEstimator.retainingWallAreaLabel'),
            controller: _retainingWallAreaController,
            cost: result?['retainingWallCost'] as num?,
            onChanged: _scheduleCalculate,
          ),
          _AreaRow(
            label: t('costEstimator.poolAreaLabel'),
            controller: _poolAreaController,
            cost: result?['poolCost'] as num?,
            onChanged: _scheduleCalculate,
          ),
          if (_isCalculating) ...[
            const SizedBox(height: 4),
            Text(t('costEstimator.calculatingNote'), style: const TextStyle(color: AppColors.silver500, fontSize: 12)),
          ],
          if (_error != null) ...[
            const SizedBox(height: 8),
            Text(_error!, style: const TextStyle(color: AppColors.red400, fontSize: 13)),
          ],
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
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Text(t('costEstimator.resultHeading'),
                            style: const TextStyle(color: AppColors.gold400, fontWeight: FontWeight.bold, fontSize: 16)),
                      ),
                      Wrap(
                        spacing: 4,
                        children: [
                          IconButton(
                            onPressed: () => _shareResult(t),
                            icon: const Icon(Icons.share_outlined, size: 20),
                            tooltip: t('costEstimator.shareButton'),
                          ),
                          IconButton(
                            onPressed: _isSaving ? null : () => _saveEstimate(t),
                            icon: const Icon(Icons.archive_outlined, size: 20),
                            tooltip: t('costEstimator.archiveButton'),
                          ),
                          IconButton(
                            onPressed: () => _printResult(t),
                            icon: const Icon(Icons.print_outlined, size: 20),
                            tooltip: t('costEstimator.printButton'),
                          ),
                        ],
                      ),
                    ],
                  ),
                  if (_saveError != null)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 6),
                      child: Text(_saveError!, style: const TextStyle(color: AppColors.red400, fontSize: 12.5)),
                    ),
                  const SizedBox(height: 10),
                  _ResultRow(
                    label: t('costEstimator.totalAreaLabel'),
                    value: '${_formatTl(result['totalArea'])} m²',
                  ),
                  _ResultRow(
                    label: t('costEstimator.averageUnitPriceLabel'),
                    value: '${_formatTl(result['averageUnitPrice'])} ₺/m²',
                  ),
                  _ResultRow(
                    label: t('costEstimator.totalCostLabel'),
                    value: '${_formatTl(result['totalCostMin'])} – ${_formatTl(result['totalCostMax'])} ₺',
                    emphasize: true,
                  ),
                  _ResultRow(
                    label: t('costEstimator.laborMaterialShareLabel'),
                    value: t('costEstimator.laborMaterialShareValue', vars: {
                      'labor': '${result['laborSharePercent']}',
                      'material': '${result['materialSharePercent']}',
                    }),
                  ),
                  const SizedBox(height: 10),
                  if ((result['steelTons'] as num? ?? 0) > 0)
                    _ResultRow(
                      label: t('costEstimator.steelEstimateLabel'),
                      value: '${result['steelTons']} ton · ${_formatTl(result['steelCost'])} ₺',
                    ),
                  if ((result['concreteVolume'] as num? ?? 0) > 0)
                    _ResultRow(
                      label: t('costEstimator.concreteEstimateLabel'),
                      value: '${result['concreteVolume']} m³ · ${_formatTl(result['concreteCost'])} ₺',
                    ),
                  if ((result['excavationCost'] as num? ?? 0) > 0)
                    _ResultRow(
                      label: t('costEstimator.excavationEstimateLabel'),
                      value: '${result['excavationVolume']} m³ · ${_formatTl(result['excavationCost'])} ₺',
                    ),
                  if ((result['landscapingCost'] as num? ?? 0) > 0)
                    _ResultRow(
                      label: t('costEstimator.landscapingEstimateLabel'),
                      value: '${result['openLandArea']} m² · ${_formatTl(result['landscapingCost'])} ₺',
                    ),
                  const SizedBox(height: 10),
                  _ResultRow(
                    label: t('costEstimator.inflationScenarioLabel'),
                    value: '${_formatTl(result['inflationScenarioCost'])} ₺',
                  ),
                  Padding(
                    padding: const EdgeInsets.only(top: 4),
                    child: Text(t('costEstimator.inflationScenarioNote'),
                        style: const TextStyle(color: AppColors.silver500, fontSize: 11)),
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

class _AreaRow extends StatelessWidget {
  final String label;
  final TextEditingController controller;
  final num? cost;
  final VoidCallback onChanged;

  const _AreaRow({required this.label, required this.controller, required this.cost, required this.onChanged});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(top: 12),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          Expanded(
            child: TextField(
              controller: controller,
              keyboardType: TextInputType.number,
              decoration: InputDecoration(labelText: label, hintText: '0'),
              onChanged: (_) => onChanged(),
            ),
          ),
          const SizedBox(width: 8),
          SizedBox(
            width: 90,
            child: Text(
              cost != null && cost! > 0 ? '${_formatTl(cost)} ₺' : '',
              textAlign: TextAlign.right,
              style: const TextStyle(color: AppColors.silver300, fontSize: 12, fontWeight: FontWeight.w600),
            ),
          ),
        ],
      ),
    );
  }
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
