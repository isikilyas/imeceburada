import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
import '../core/locale_store.dart';
import '../theme/app_theme.dart';

/// Bir kişiyi tek dokunuşla aramaya davet eden buton — web'deki
/// PhoneCallButton ile aynı, WhatsApp butonunun yanına eklenir.
class PhoneCallButton extends StatelessWidget {
  final String phone;
  final bool disabled;
  final String? disabledLabel;

  const PhoneCallButton({
    super.key,
    required this.phone,
    this.disabled = false,
    this.disabledLabel,
  });

  Future<void> _call() async {
    await launchUrl(Uri(scheme: 'tel', path: phone));
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    if (disabled) {
      return Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
        decoration: BoxDecoration(
          border: Border.all(color: AppColors.ink800),
          borderRadius: BorderRadius.circular(6),
        ),
        child: Text(
          '🔴 ${disabledLabel ?? t('widgets.phoneCall.unavailable')}',
          style: const TextStyle(color: AppColors.silver500, fontSize: 13),
        ),
      );
    }
    return OutlinedButton.icon(
      onPressed: _call,
      style: OutlinedButton.styleFrom(foregroundColor: AppColors.gold400, side: const BorderSide(color: AppColors.ink700)),
      icon: const Text('📞'),
      label: Text(t('widgets.phoneCall.call')),
    );
  }
}
