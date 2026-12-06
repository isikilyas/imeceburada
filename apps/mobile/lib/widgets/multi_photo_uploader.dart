import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:provider/provider.dart';
import '../core/api_client.dart';
import '../core/auth_store.dart';
import '../core/locale_store.dart';
import '../theme/app_theme.dart';

const _maxSizeBytes = 5 * 1024 * 1024;
const _maxSizeMb = 5;

/// Ürün ilanı / referans proje gibi birden fazla görsel içerebilen kayıtlar
/// için ortak çoklu fotoğraf yükleyici — web'deki MultiPhotoUploader ile aynı
/// davranış (endpoint hem ekleme hem silme için aynı yol, silme JSON body'de
/// {url} ile yapılır).
class MultiPhotoUploader extends StatefulWidget {
  const MultiPhotoUploader({
    super.key,
    required this.photoUrls,
    required this.uploadPath,
    required this.max,
    required this.onChanged,
  });

  final List<String> photoUrls;
  final String uploadPath;
  final int max;
  final ValueChanged<List<String>> onChanged;

  @override
  State<MultiPhotoUploader> createState() => _MultiPhotoUploaderState();
}

class _MultiPhotoUploaderState extends State<MultiPhotoUploader> {
  bool _isBusy = false;
  String? _error;

  int get _remaining => widget.max - widget.photoUrls.length;

  Future<void> _pickAndUpload() async {
    final t = context.read<LocaleStore>().t;
    final authStore = context.read<AuthStore>();
    final picked = await ImagePicker().pickMultiImage(imageQuality: 90);
    if (picked.isEmpty) return;

    final selected = picked.take(_remaining).toList();
    final files = <(List<int>, String)>[];
    for (final p in selected) {
      final bytes = await p.readAsBytes();
      if (bytes.length > _maxSizeBytes) {
        setState(() => _error = t('formComponents.photoUploader.fileTooLarge', vars: {'size': '$_maxSizeMb'}));
        return;
      }
      files.add((bytes, p.name));
    }

    setState(() {
      _isBusy = true;
      _error = null;
    });
    try {
      final result = await authStore.authorizedUploadMultiple(
        widget.uploadPath,
        fieldName: 'photos',
        files: files,
      ) as Map<String, dynamic>?;
      final newUrls = (result?['photoUrls'] as List?)?.cast<String>() ?? widget.photoUrls;
      widget.onChanged(newUrls);
    } on ApiException catch (e) {
      setState(() => _error = e.message);
    } catch (_) {
      setState(() => _error = t('formComponents.photoUploader.uploadFailed'));
    } finally {
      if (mounted) setState(() => _isBusy = false);
    }
  }

  Future<void> _remove(String url) async {
    final t = context.read<LocaleStore>().t;
    setState(() {
      _isBusy = true;
      _error = null;
    });
    try {
      final result = await context.read<AuthStore>().authorizedDelete(widget.uploadPath, body: {'url': url})
          as Map<String, dynamic>?;
      final newUrls = (result?['photoUrls'] as List?)?.cast<String>() ??
          widget.photoUrls.where((u) => u != url).toList();
      widget.onChanged(newUrls);
    } on ApiException catch (e) {
      setState(() => _error = e.message);
    } catch (_) {
      setState(() => _error = t('formComponents.photoUploader.removeFailed'));
    } finally {
      if (mounted) setState(() => _isBusy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    final apiOrigin = context.read<AuthStore>().apiOrigin;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            for (final url in widget.photoUrls)
              Stack(
                children: [
                  ClipRRect(
                    borderRadius: BorderRadius.circular(8),
                    child: Image.network('$apiOrigin$url', width: 72, height: 72, fit: BoxFit.cover),
                  ),
                  Positioned(
                    right: 2,
                    top: 2,
                    child: GestureDetector(
                      onTap: _isBusy ? null : () => _remove(url),
                      child: Container(
                        padding: const EdgeInsets.all(2),
                        decoration: const BoxDecoration(color: Colors.black54, shape: BoxShape.circle),
                        child: const Icon(Icons.close, size: 14, color: Colors.white),
                      ),
                    ),
                  ),
                ],
              ),
            if (_remaining > 0)
              InkWell(
                onTap: _isBusy ? null : _pickAndUpload,
                child: Container(
                  width: 72,
                  height: 72,
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(color: AppColors.ink700, style: BorderStyle.solid),
                  ),
                  child: _isBusy
                      ? const Center(child: SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2)))
                      : const Icon(Icons.add_a_photo_outlined, color: AppColors.silver500),
                ),
              ),
          ],
        ),
        const SizedBox(height: 4),
        Text(
          t('formComponents.photoUploader.countHint', vars: {'count': '${widget.photoUrls.length}', 'max': '${widget.max}'}),
          style: const TextStyle(color: AppColors.silver500, fontSize: 11),
        ),
        if (_error != null) ...[
          const SizedBox(height: 4),
          Text(_error!, style: const TextStyle(color: AppColors.red400, fontSize: 11)),
        ],
      ],
    );
  }
}
