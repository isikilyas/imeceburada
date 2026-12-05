import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:provider/provider.dart';
import '../core/api_client.dart';
import '../core/auth_store.dart';
import '../core/locale_store.dart';
import '../theme/app_theme.dart';

const _maxSizeBytes = 5 * 1024 * 1024;
const _maxSizeMb = 5;

/// Hesabım panellerinde ortak profil fotoğrafı/logo yükleme bileşeni —
/// web'deki CandidatePhotoUploader/CompanyLogoUploader ile aynı davranış.
class PhotoUploader extends StatefulWidget {
  const PhotoUploader({
    super.key,
    required this.photoUrl,
    required this.uploadPath,
    required this.fieldName,
    required this.onChanged,
  });

  final String? photoUrl;
  final String uploadPath;
  final String fieldName;
  final ValueChanged<String?> onChanged;

  @override
  State<PhotoUploader> createState() => _PhotoUploaderState();
}

class _PhotoUploaderState extends State<PhotoUploader> {
  bool _isUploading = false;
  String? _error;
  bool _success = false;

  Future<void> _pickAndUpload() async {
    final t = context.read<LocaleStore>().t;
    final authStore = context.read<AuthStore>();
    final picked = await ImagePicker().pickImage(source: ImageSource.gallery, imageQuality: 90);
    if (picked == null) return;

    final bytes = await picked.readAsBytes();
    if (bytes.length > _maxSizeBytes) {
      setState(() => _error = t('formComponents.photoUploader.fileTooLarge', vars: {'size': '$_maxSizeMb'}));
      return;
    }

    setState(() {
      _isUploading = true;
      _error = null;
      _success = false;
    });
    try {
      final result = await authStore.authorizedUpload(
            widget.uploadPath,
            fieldName: widget.fieldName,
            bytes: bytes,
            filename: picked.name,
          ) as Map<String, dynamic>?;
      final newUrl = result?['photoUrl'] as String? ?? result?['logoUrl'] as String?;
      widget.onChanged(newUrl);
      setState(() => _success = true);
    } on ApiException catch (e) {
      setState(() => _error = e.message);
    } catch (_) {
      setState(() => _error = t('formComponents.photoUploader.uploadFailed'));
    } finally {
      if (mounted) setState(() => _isUploading = false);
    }
  }

  Future<void> _remove() async {
    final t = context.read<LocaleStore>().t;
    setState(() {
      _isUploading = true;
      _error = null;
      _success = false;
    });
    try {
      await context.read<AuthStore>().authorizedDelete(widget.uploadPath);
      widget.onChanged(null);
      setState(() => _success = true);
    } on ApiException catch (e) {
      setState(() => _error = e.message);
    } catch (_) {
      setState(() => _error = t('formComponents.photoUploader.removeFailed'));
    } finally {
      if (mounted) setState(() => _isUploading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    final apiOrigin = context.read<AuthStore>().apiOrigin;
    final photoUrl = widget.photoUrl;
    return Padding(
      padding: const EdgeInsets.only(bottom: 14),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          CircleAvatar(
            radius: 36,
            backgroundColor: AppColors.ink800,
            foregroundImage: photoUrl != null ? NetworkImage('$apiOrigin$photoUrl') : null,
            child: photoUrl == null
                ? const Icon(Icons.person_outline, color: AppColors.silver500, size: 32)
                : null,
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    OutlinedButton(
                      onPressed: _isUploading ? null : _pickAndUpload,
                      child: Text(_isUploading
                          ? t('common.loading')
                          : photoUrl != null
                              ? t('formComponents.photoUploader.change')
                              : t('formComponents.photoUploader.uploadCandidate')),
                    ),
                    if (photoUrl != null)
                      TextButton(
                        onPressed: _isUploading ? null : _remove,
                        style: TextButton.styleFrom(foregroundColor: AppColors.red400),
                        child: Text(t('formComponents.photoUploader.remove')),
                      ),
                  ],
                ),
                const SizedBox(height: 4),
                Text(
                  t('formComponents.photoUploader.hint', vars: {'size': '$_maxSizeMb'}),
                  style: const TextStyle(color: AppColors.silver500, fontSize: 11),
                ),
                if (_error != null) ...[
                  const SizedBox(height: 4),
                  Text(_error!, style: const TextStyle(color: AppColors.red400, fontSize: 11)),
                ],
                if (_success) ...[
                  const SizedBox(height: 4),
                  Text(t('formComponents.photoUploader.saved'), style: const TextStyle(color: Colors.green, fontSize: 11)),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}
