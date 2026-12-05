import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/api_client.dart';
import '../../core/auth_store.dart';
import '../../core/locale_store.dart';
import '../../theme/app_theme.dart';
import '../../widgets/account_security_sections.dart';
import '../../widgets/password_field.dart';
import '../../widgets/photo_uploader.dart';

class AdminAccountScreen extends StatefulWidget {
  const AdminAccountScreen({super.key});

  @override
  State<AdminAccountScreen> createState() => _AdminAccountScreenState();
}

class _AdminAccountScreenState extends State<AdminAccountScreen> {
  bool _isLoading = true;
  String? _loadError;
  Map<String, dynamic>? _profile;

  final _titleController = TextEditingController();
  final _phoneController = TextEditingController();
  String _saveStatus = '';
  String? _saveError;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _titleController.dispose();
    _phoneController.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() {
      _isLoading = true;
      _loadError = null;
    });
    try {
      final raw = await context.read<AuthStore>().authorizedGet('/users/me/profile');
      final profile = raw as Map<String, dynamic>;
      setState(() {
        _profile = profile;
        _titleController.text = profile['title'] as String? ?? '';
        _phoneController.text = profile['phone'] as String? ?? '';
      });
    } on ApiException catch (e) {
      setState(() => _loadError = e.message);
    } catch (_) {
      setState(() => _loadError = context.read<LocaleStore>().t('adminAccount.connectionError'));
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _save() async {
    setState(() {
      _saveStatus = 'saving';
      _saveError = null;
    });
    try {
      await context.read<AuthStore>().authorizedPatch('/users/me/profile/admin', body: {
        'title': _titleController.text.trim().isEmpty ? null : _titleController.text.trim(),
        'phone': _phoneController.text.trim().isEmpty ? null : _phoneController.text.trim(),
      });
      setState(() => _saveStatus = 'saved');
    } on ApiException catch (e) {
      setState(() {
        _saveStatus = '';
        _saveError = e.message;
      });
    } catch (_) {
      setState(() {
        _saveStatus = '';
        _saveError = context.read<LocaleStore>().t('adminAccount.saveFailed');
      });
    }
  }

  String _formatDate(String? iso) {
    if (iso == null) return '-';
    final dt = DateTime.tryParse(iso);
    if (dt == null) return '-';
    return '${dt.day.toString().padLeft(2, '0')}.${dt.month.toString().padLeft(2, '0')}.${dt.year}';
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    return Scaffold(
      appBar: AppBar(title: Text(t('adminAccount.title'))),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator(color: AppColors.gold500))
          : _loadError != null
              ? Center(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Text(_loadError!, style: const TextStyle(color: AppColors.red400)),
                  ),
                )
              : SingleChildScrollView(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      _InfoCard(profile: _profile!, formatDate: _formatDate, t: t),
                      const SizedBox(height: 16),
                      AccountSectionCard(
                        title: t('adminAccount.infoHeading'),
                        children: [
                          PhotoUploader(
                            photoUrl: _profile!['photoUrl'] as String?,
                            uploadPath: '/users/me/admin-photo',
                            fieldName: 'photo',
                            onChanged: (url) => setState(() => _profile!['photoUrl'] = url),
                          ),
                          TextField(
                            controller: _titleController,
                            decoration: InputDecoration(labelText: t('adminAccount.titleLabel')),
                          ),
                          const SizedBox(height: 12),
                          TextField(
                            controller: _phoneController,
                            decoration: InputDecoration(labelText: t('adminAccount.phoneLabel')),
                          ),
                          if (_saveError != null) ...[
                            const SizedBox(height: 8),
                            Text(_saveError!, style: const TextStyle(color: AppColors.red400, fontSize: 12)),
                          ],
                          if (_saveStatus == 'saved') ...[
                            const SizedBox(height: 8),
                            Text(t('adminAccount.saved'), style: const TextStyle(color: Colors.green, fontSize: 12)),
                          ],
                          const SizedBox(height: 12),
                          ElevatedButton(
                            onPressed: _saveStatus == 'saving' ? null : _save,
                            child: Text(_saveStatus == 'saving' ? t('adminAccount.saving') : t('adminAccount.saveButton')),
                          ),
                        ],
                      ),
                      const SizedBox(height: 16),
                      const ChangePasswordSection(),
                      const SizedBox(height: 16),
                      const ChangeEmailSection(),
                      const SizedBox(height: 16),
                      const LogoutAllSection(),
                      const SizedBox(height: 16),
                      const _DeleteAccountSection(),
                    ],
                  ),
                ),
    );
  }
}

class _InfoCard extends StatelessWidget {
  const _InfoCard({required this.profile, required this.formatDate, required this.t});

  final Map<String, dynamic> profile;
  final String Function(String?) formatDate;
  final String Function(String key, {Map<String, String>? vars}) t;

  @override
  Widget build(BuildContext context) {
    final pendingEmail = profile['pendingEmail'] as String?;
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppColors.ink900,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppColors.ink700),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _InfoRow(label: t('adminAccount.emailLabel'), value: profile['email'] as String? ?? '-'),
          const SizedBox(height: 8),
          _InfoRow(label: t('adminAccount.createdAtLabel'), value: formatDate(profile['accountCreatedAt'] as String?)),
          const SizedBox(height: 8),
          _InfoRow(label: t('adminAccount.lastLoginLabel'), value: formatDate(profile['lastLoginAt'] as String?)),
          if (pendingEmail != null) ...[
            const SizedBox(height: 12),
            Text(
              t('adminAccount.pendingEmailNotice', vars: {'email': pendingEmail}),
              style: const TextStyle(color: AppColors.gold400, fontSize: 12),
            ),
          ],
        ],
      ),
    );
  }
}

class _InfoRow extends StatelessWidget {
  const _InfoRow({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(label, style: const TextStyle(color: AppColors.silver500, fontSize: 13)),
        Text(value, style: const TextStyle(color: AppColors.silver300, fontSize: 13, fontWeight: FontWeight.w500)),
      ],
    );
  }
}

class _DeleteAccountSection extends StatefulWidget {
  const _DeleteAccountSection();

  @override
  State<_DeleteAccountSection> createState() => _DeleteAccountSectionState();
}

class _DeleteAccountSectionState extends State<_DeleteAccountSection> {
  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    return AccountSectionCard(
      title: t('profile.deleteAccountButton'),
      children: [
        TextButton(
          onPressed: () => showDialog(
            context: context,
            builder: (_) => const _DeleteAccountDialog(),
          ),
          style: TextButton.styleFrom(foregroundColor: AppColors.red400),
          child: Text(t('profile.deleteAccountButton')),
        ),
      ],
    );
  }
}

class _DeleteAccountDialog extends StatefulWidget {
  const _DeleteAccountDialog();

  @override
  State<_DeleteAccountDialog> createState() => _DeleteAccountDialogState();
}

class _DeleteAccountDialogState extends State<_DeleteAccountDialog> {
  final _passwordController = TextEditingController();
  bool _isSubmitting = false;
  String? _error;

  @override
  void dispose() {
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _confirm() async {
    setState(() {
      _isSubmitting = true;
      _error = null;
    });
    try {
      await context.read<AuthStore>().deleteAccount(password: _passwordController.text);
      if (mounted) Navigator.of(context).pop();
    } on ApiException catch (e) {
      setState(() => _error = e.message);
    } catch (_) {
      setState(() => _error = context.read<LocaleStore>().t('profile.deleteAccountFailed'));
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    return AlertDialog(
      title: Text(t('profile.deleteAccountDialogTitle')),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(t('profile.deleteAccountDialogWarning'), style: const TextStyle(fontSize: 13)),
          const SizedBox(height: 16),
          PasswordField(controller: _passwordController, labelText: t('profile.deleteAccountPasswordLabel')),
          if (_error != null) ...[
            const SizedBox(height: 8),
            Text(_error!, style: const TextStyle(color: AppColors.red400, fontSize: 12)),
          ],
        ],
      ),
      actions: [
        TextButton(
          onPressed: _isSubmitting ? null : () => Navigator.of(context).pop(),
          child: Text(t('profile.deleteAccountCancelButton')),
        ),
        TextButton(
          onPressed: _isSubmitting ? null : _confirm,
          style: TextButton.styleFrom(foregroundColor: AppColors.red400),
          child: Text(t('profile.deleteAccountConfirmButton')),
        ),
      ],
    );
  }
}
