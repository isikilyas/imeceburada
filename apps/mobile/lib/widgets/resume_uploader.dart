import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../core/api_client.dart';
import '../core/auth_store.dart';
import '../core/locale_store.dart';
import '../theme/app_theme.dart';

const _maxSizeBytes = 5 * 1024 * 1024;
const _maxSizeMb = 5;

/// Aday profilinde opsiyonel PDF özgeçmiş yükleme bileşeni — web'deki
/// ResumeUploader ile aynı davranış.
class ResumeUploader extends StatefulWidget {
  const ResumeUploader({super.key, required this.fileName, required this.onChanged});

  final String? fileName;
  final ValueChanged<String?> onChanged;

  @override
  State<ResumeUploader> createState() => _ResumeUploaderState();
}

class _ResumeUploaderState extends State<ResumeUploader> {
  bool _isUploading = false;
  String? _error;
  bool _success = false;

  Future<void> _pickAndUpload() async {
    final t = context.read<LocaleStore>().t;
    final authStore = context.read<AuthStore>();
    final picked = await FilePicker.platform.pickFiles(
      type: FileType.custom,
      allowedExtensions: ['pdf'],
      withData: true,
    );
    final file = picked?.files.single;
    if (file == null || file.bytes == null) return;

    if (file.bytes!.length > _maxSizeBytes) {
      setState(() => _error = t('formComponents.resumeUploader.fileTooLarge', vars: {'size': '$_maxSizeMb'}));
      return;
    }

    setState(() {
      _isUploading = true;
      _error = null;
      _success = false;
    });
    try {
      final result = await authStore.authorizedUpload(
        '/users/me/candidate-resume',
        fieldName: 'resume',
        bytes: file.bytes!,
        filename: file.name,
      ) as Map<String, dynamic>?;
      widget.onChanged(result?['resumeFileName'] as String? ?? file.name);
      setState(() => _success = true);
    } on ApiException catch (e) {
      setState(() => _error = e.message);
    } catch (_) {
      setState(() => _error = t('formComponents.resumeUploader.uploadFailed'));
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
      await context.read<AuthStore>().authorizedDelete('/users/me/candidate-resume');
      widget.onChanged(null);
      setState(() => _success = true);
    } on ApiException catch (e) {
      setState(() => _error = e.message);
    } catch (_) {
      setState(() => _error = t('formComponents.resumeUploader.removeFailed'));
    } finally {
      if (mounted) setState(() => _isUploading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    final fileName = widget.fileName;
    return Padding(
      padding: const EdgeInsets.only(bottom: 14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (fileName != null)
            Padding(
              padding: const EdgeInsets.only(bottom: 6),
              child: Text(
                t('formComponents.resumeUploader.currentFile', vars: {'name': fileName}),
                style: const TextStyle(color: AppColors.silver300, fontSize: 13),
              ),
            ),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              OutlinedButton(
                onPressed: _isUploading ? null : _pickAndUpload,
                child: Text(_isUploading
                    ? t('common.loading')
                    : fileName != null
                        ? t('formComponents.resumeUploader.change')
                        : t('formComponents.resumeUploader.upload')),
              ),
              if (fileName != null)
                TextButton(
                  onPressed: _isUploading ? null : _remove,
                  style: TextButton.styleFrom(foregroundColor: AppColors.red400),
                  child: Text(t('formComponents.resumeUploader.remove')),
                ),
            ],
          ),
          const SizedBox(height: 4),
          Text(
            t('formComponents.resumeUploader.hint', vars: {'size': '$_maxSizeMb'}),
            style: const TextStyle(color: AppColors.silver500, fontSize: 11),
          ),
          if (_error != null) ...[
            const SizedBox(height: 4),
            Text(_error!, style: const TextStyle(color: AppColors.red400, fontSize: 11)),
          ],
          if (_success) ...[
            const SizedBox(height: 4),
            Text(t('formComponents.resumeUploader.saved'), style: const TextStyle(color: Colors.green, fontSize: 11)),
          ],
        ],
      ),
    );
  }
}
