import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../core/api_client.dart';
import '../core/auth_store.dart';
import '../core/locale_store.dart';
import '../models/portfolio_item.dart';
import '../theme/app_theme.dart';
import 'multi_photo_uploader.dart';

/// Firma/taşeron panelinde referans proje (isim + en fazla 4 görsel) ekleyip
/// yönetme bölümü — web'deki PortfolioSection ile aynı davranış.
class PortfolioSection extends StatefulWidget {
  const PortfolioSection({super.key, required this.maxItems});

  final int maxItems;

  @override
  State<PortfolioSection> createState() => _PortfolioSectionState();
}

class _PortfolioSectionState extends State<PortfolioSection> {
  bool _isLoading = true;
  List<PortfolioItem> _items = [];
  final _titleController = TextEditingController();
  bool _isSubmitting = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _titleController.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() => _isLoading = true);
    try {
      final raw = await context.read<AuthStore>().authorizedGet('/portfolio/mine');
      final items = (raw as List).map((e) => PortfolioItem.fromJson(e as Map<String, dynamic>)).toList();
      setState(() => _items = items);
    } catch (_) {
      // sessizce geç
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _create() async {
    final title = _titleController.text.trim();
    if (title.length < 2) return;
    setState(() {
      _isSubmitting = true;
      _error = null;
    });
    try {
      await context.read<AuthStore>().authorizedPost('/portfolio', body: {'title': title});
      _titleController.clear();
      await _load();
    } on ApiException catch (e) {
      setState(() => _error = e.message);
    } catch (_) {
      setState(() => _error = context.read<LocaleStore>().t('portfolio.createFailed'));
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  Future<void> _remove(String id) async {
    final t = context.read<LocaleStore>().t;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        content: Text(t('portfolio.deleteConfirm')),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(false),
            child: Text(t('profile.deleteAccountCancelButton')),
          ),
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(true),
            child: Text(t('portfolio.deleteButton')),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;
    await context.read<AuthStore>().authorizedDelete('/portfolio/$id');
    await _load();
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    final atLimit = _items.length >= widget.maxItems;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(t('portfolio.heading'), style: Theme.of(context).textTheme.titleLarge?.copyWith(fontSize: 18)),
            Text(
              t('portfolio.countHint', vars: {'count': '${_items.length}', 'max': '${widget.maxItems}'}),
              style: const TextStyle(color: AppColors.silver500, fontSize: 12),
            ),
          ],
        ),
        const SizedBox(height: 4),
        Text(t('portfolio.hint'), style: const TextStyle(color: AppColors.silver500, fontSize: 12)),
        const SizedBox(height: 12),
        if (_isLoading)
          const Center(child: CircularProgressIndicator(color: AppColors.gold500))
        else
          ..._items.map(
            (item) => Card(
              margin: const EdgeInsets.only(bottom: 10),
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(child: Text(item.title, style: const TextStyle(fontWeight: FontWeight.w500))),
                        TextButton(
                          onPressed: () => _remove(item.id),
                          child: Text(t('portfolio.deleteButton')),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    MultiPhotoUploader(
                      photoUrls: item.photoUrls,
                      uploadPath: '/portfolio/${item.id}/photos',
                      max: 4,
                      onChanged: (_) => _load(),
                    ),
                  ],
                ),
              ),
            ),
          ),
        if (!atLimit) ...[
          Row(
            children: [
              Expanded(
                child: TextField(
                  controller: _titleController,
                  decoration: InputDecoration(labelText: t('portfolio.titlePlaceholder')),
                ),
              ),
              const SizedBox(width: 8),
              ElevatedButton(
                onPressed: _isSubmitting ? null : _create,
                child: Text(t('portfolio.addButton')),
              ),
            ],
          ),
        ],
        if (_error != null) ...[
          const SizedBox(height: 8),
          Text(_error!, style: const TextStyle(color: AppColors.red400)),
        ],
      ],
    );
  }
}
