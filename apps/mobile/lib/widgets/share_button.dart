import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
import '../core/constants.dart';
import '../core/locale_store.dart';

/// Bir ilanı WhatsApp, Facebook veya Instagram'da paylaşmak için seçenek menüsü açar.
/// Instagram'ın WhatsApp/Facebook gibi önceden doldurulmuş bir paylaşım linki yok —
/// bu yüzden metni/linki panoya kopyalayıp Instagram'ı açıyoruz, kullanıcı hikaye/DM'ye
/// kendi yapıştırıyor.
class ShareButton extends StatelessWidget {
  final String text;
  final String path;
  const ShareButton({super.key, required this.text, required this.path});

  String get _url => '$kWebBaseUrl$path';
  String get _message => '$text $_url';

  Future<void> _shareWhatsApp() async {
    final uri = Uri.parse('https://wa.me/?text=${Uri.encodeComponent(_message)}');
    await launchUrl(uri, mode: LaunchMode.externalApplication);
  }

  Future<void> _shareFacebook() async {
    final uri = Uri.parse('https://www.facebook.com/sharer/sharer.php?u=${Uri.encodeComponent(_url)}');
    await launchUrl(uri, mode: LaunchMode.externalApplication);
  }

  Future<void> _shareInstagram() async {
    await Clipboard.setData(ClipboardData(text: _message));
    await launchUrl(Uri.parse('https://www.instagram.com/'), mode: LaunchMode.externalApplication);
  }

  Future<void> _copyLink(BuildContext context) async {
    await Clipboard.setData(ClipboardData(text: _message));
    if (!context.mounted) return;
    final t = context.read<LocaleStore>().t;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(t('widgets.share.copied'))));
  }

  void _openMenu(BuildContext context) {
    final t = context.read<LocaleStore>().t;
    showModalBottomSheet(
      context: context,
      builder: (sheetContext) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ListTile(
              leading: const Text('💬', style: TextStyle(fontSize: 20)),
              title: Text(t('widgets.share.whatsapp')),
              onTap: () {
                Navigator.pop(sheetContext);
                _shareWhatsApp();
              },
            ),
            ListTile(
              leading: const Text('📘', style: TextStyle(fontSize: 20)),
              title: Text(t('widgets.share.facebook')),
              onTap: () {
                Navigator.pop(sheetContext);
                _shareFacebook();
              },
            ),
            ListTile(
              leading: const Text('📷', style: TextStyle(fontSize: 20)),
              title: Text(t('widgets.share.instagram')),
              onTap: () {
                Navigator.pop(sheetContext);
                _shareInstagram();
              },
            ),
            ListTile(
              leading: const Text('🔗', style: TextStyle(fontSize: 20)),
              title: Text(t('widgets.share.copyLink')),
              onTap: () {
                Navigator.pop(sheetContext);
                _copyLink(context);
              },
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    return IconButton(
      tooltip: t('widgets.share.tooltip'),
      icon: const Icon(Icons.share_outlined),
      onPressed: () => _openMenu(context),
    );
  }
}
