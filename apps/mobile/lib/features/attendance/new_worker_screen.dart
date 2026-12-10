import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/api_client.dart';
import '../../core/auth_store.dart';
import '../../core/locale_store.dart';
import '../../models/attendance.dart';
import '../../theme/app_theme.dart';

class NewWorkerScreen extends StatefulWidget {
  final String siteId;
  const NewWorkerScreen({super.key, required this.siteId});

  @override
  State<NewWorkerScreen> createState() => _NewWorkerScreenState();
}

class _NewWorkerScreenState extends State<NewWorkerScreen> {
  final _nameController = TextEditingController();
  final _tradeController = TextEditingController();
  final _wageController = TextEditingController();
  PayUnit _payUnit = PayUnit.daily;
  bool _isSubmitting = false;
  String? _error;

  Future<void> _submit() async {
    final t = context.read<LocaleStore>().t;
    if (_nameController.text.trim().length < 2) {
      setState(() => _error = t('attendance.nameTooShort'));
      return;
    }
    setState(() {
      _isSubmitting = true;
      _error = null;
    });
    try {
      await context.read<AuthStore>().authorizedPost('/attendance/sites/${widget.siteId}/workers', body: {
        'fullName': _nameController.text.trim(),
        if (_tradeController.text.trim().isNotEmpty) 'tradeCategory': _tradeController.text.trim(),
        'payUnit': _payUnit.toJson(),
        if (_wageController.text.trim().isNotEmpty) 'wageRate': int.tryParse(_wageController.text.trim()),
      });
      if (mounted) Navigator.of(context).pop(true);
    } on ApiException catch (e) {
      setState(() => _error = e.message);
    } catch (_) {
      setState(() => _error = t('attendance.createFailed'));
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    final isHourly = _payUnit == PayUnit.hourly;
    return Scaffold(
      appBar: AppBar(title: Text(t('attendance.addWorkerCta'))),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          TextField(
            controller: _nameController,
            decoration: InputDecoration(
              labelText: t('attendance.workerNameLabel'),
              hintText: t('attendance.workerNamePlaceholder'),
            ),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _tradeController,
            decoration: InputDecoration(
              labelText: t('attendance.tradeCategoryLabel'),
              hintText: t('attendance.tradeCategoryPlaceholder'),
            ),
          ),
          const SizedBox(height: 16),
          Text(t('attendance.payUnitLabel'), style: const TextStyle(fontSize: 13, color: AppColors.silver500)),
          const SizedBox(height: 6),
          Row(
            children: [
              for (final unit in PayUnit.values)
                Expanded(
                  child: Padding(
                    padding: EdgeInsets.only(right: unit == PayUnit.daily ? 8 : 0),
                    child: OutlinedButton(
                      onPressed: () => setState(() => _payUnit = unit),
                      style: OutlinedButton.styleFrom(
                        backgroundColor: _payUnit == unit ? AppColors.gold500.withValues(alpha: 0.15) : null,
                        side: BorderSide(color: _payUnit == unit ? AppColors.gold500 : AppColors.ink700),
                        foregroundColor: _payUnit == unit ? AppColors.gold400 : AppColors.silver400,
                      ),
                      child: Text(t(unit == PayUnit.daily ? 'attendance.payUnitDaily' : 'attendance.payUnitHourly')),
                    ),
                  ),
                ),
            ],
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _wageController,
            keyboardType: TextInputType.number,
            decoration: InputDecoration(
              labelText: t(isHourly ? 'attendance.hourlyWageLabel' : 'attendance.dailyWageLabel'),
            ),
          ),
          const SizedBox(height: 4),
          Text(
            t(isHourly ? 'attendance.hourlyWageHint' : 'attendance.dailyWageHint'),
            style: const TextStyle(fontSize: 12, color: Colors.grey),
          ),
          if (_error != null) ...[
            const SizedBox(height: 12),
            Text(_error!, style: const TextStyle(color: Colors.redAccent)),
          ],
          const SizedBox(height: 20),
          FilledButton(
            onPressed: _isSubmitting ? null : _submit,
            child: Text(t('attendance.addWorkerSubmit')),
          ),
        ],
      ),
    );
  }
}
