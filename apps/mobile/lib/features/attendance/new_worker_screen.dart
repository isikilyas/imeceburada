import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/api_client.dart';
import '../../core/auth_store.dart';
import '../../core/locale_store.dart';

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
  bool _isSubmitting = false;
  String? _error;

  Future<void> _submit() async {
    final t = context.read<LocaleStore>().t;
    if (_nameController.text.trim().isEmpty) {
      setState(() => _error = t('attendance.workerNameLabel'));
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
        if (_wageController.text.trim().isNotEmpty) 'dailyWage': int.tryParse(_wageController.text.trim()),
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
          const SizedBox(height: 12),
          TextField(
            controller: _wageController,
            keyboardType: TextInputType.number,
            decoration: InputDecoration(labelText: t('attendance.dailyWageLabel')),
          ),
          const SizedBox(height: 4),
          Text(t('attendance.dailyWageHint'), style: const TextStyle(fontSize: 12, color: Colors.grey)),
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
