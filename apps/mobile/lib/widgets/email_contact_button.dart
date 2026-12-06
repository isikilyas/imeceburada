import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
import '../core/locale_store.dart';
import '../theme/app_theme.dart';

/// Bir kişiyi e-posta ile doğrudan iletişime geçmeye davet eden buton.
class EmailContactButton extends StatelessWidget {
  final String email;
  final String? subject;

  const EmailContactButton({super.key, required this.email, this.subject});

  Future<void> _open() async {
    final uri = Uri(scheme: 'mailto', path: email, query: subject != null ? 'subject=${Uri.encodeComponent(subject!)}' : null);
    await launchUrl(uri);
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    return OutlinedButton.icon(
      onPressed: _open,
      style: OutlinedButton.styleFrom(foregroundColor: AppColors.gold400, side: const BorderSide(color: AppColors.ink700)),
      icon: const Text('✉️'),
      label: Text(t('widgets.emailContact.buttonLabel')),
    );
  }
}
