import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/api_client.dart';
import '../../core/auth_store.dart';
import '../../core/constants.dart';
import '../../core/locale_store.dart';
import '../../widgets/province_district_picker.dart';

class NewSiteScreen extends StatefulWidget {
  const NewSiteScreen({super.key});

  @override
  State<NewSiteScreen> createState() => _NewSiteScreenState();
}

class _NewSiteScreenState extends State<NewSiteScreen> {
  final _nameController = TextEditingController();
  final _addressController = TextEditingController();
  String _city = turkishProvinces.first;
  String _district = '';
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
      await context.read<AuthStore>().authorizedPost('/attendance/sites', body: {
        'name': _nameController.text.trim(),
        'city': _city,
        if (_district.isNotEmpty) 'district': _district,
        if (_addressController.text.trim().isNotEmpty) 'address': _addressController.text.trim(),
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
      appBar: AppBar(title: Text(t('attendance.newSiteCta'))),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          TextField(
            controller: _nameController,
            decoration: InputDecoration(labelText: t('attendance.siteNameLabel')),
          ),
          const SizedBox(height: 12),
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
          const SizedBox(height: 12),
          TextField(
            controller: _addressController,
            decoration: InputDecoration(labelText: t('attendance.addressLabel')),
          ),
          if (_error != null) ...[
            const SizedBox(height: 12),
            Text(_error!, style: const TextStyle(color: Colors.redAccent)),
          ],
          const SizedBox(height: 20),
          FilledButton(
            onPressed: _isSubmitting ? null : _submit,
            child: Text(t('attendance.createSiteButton')),
          ),
        ],
      ),
    );
  }
}
