import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../core/api_client.dart';
import '../core/auth_store.dart';
import '../core/locale_store.dart';
import '../theme/app_theme.dart';
import 'password_field.dart';

/// Hesabım panellerinde ortak kullanılan kart çerçevesi.
class AccountSectionCard extends StatelessWidget {
  const AccountSectionCard({super.key, required this.title, required this.children});

  final String title;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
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
          Text(title, style: const TextStyle(color: AppColors.silver300, fontWeight: FontWeight.w600)),
          const SizedBox(height: 12),
          ...children,
        ],
      ),
    );
  }
}

/// Şifre değiştirme bölümü — tüm roller için ortak, web'deki ChangePasswordForm ile aynı.
class ChangePasswordSection extends StatefulWidget {
  const ChangePasswordSection({super.key});

  @override
  State<ChangePasswordSection> createState() => _ChangePasswordSectionState();
}

class _ChangePasswordSectionState extends State<ChangePasswordSection> {
  final _currentController = TextEditingController();
  final _newController = TextEditingController();
  String _status = '';
  String? _error;

  @override
  void dispose() {
    _currentController.dispose();
    _newController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    setState(() {
      _status = 'saving';
      _error = null;
    });
    try {
      await context.read<AuthStore>().authorizedPatch('/users/me/password', body: {
        'currentPassword': _currentController.text,
        'newPassword': _newController.text,
      });
      _currentController.clear();
      _newController.clear();
      setState(() => _status = 'saved');
    } on ApiException catch (e) {
      setState(() {
        _status = '';
        _error = e.message;
      });
    } catch (_) {
      setState(() {
        _status = '';
        _error = context.read<LocaleStore>().t('adminAccount.security.changePasswordFailed');
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    return AccountSectionCard(
      title: t('adminAccount.security.changePasswordHeading'),
      children: [
        PasswordField(controller: _currentController, labelText: t('adminAccount.security.currentPasswordLabel')),
        const SizedBox(height: 12),
        PasswordField(controller: _newController, labelText: t('adminAccount.security.newPasswordLabel')),
        if (_error != null) ...[
          const SizedBox(height: 8),
          Text(_error!, style: const TextStyle(color: AppColors.red400, fontSize: 12)),
        ],
        if (_status == 'saved') ...[
          const SizedBox(height: 8),
          Text(t('adminAccount.security.passwordChanged'), style: const TextStyle(color: Colors.green, fontSize: 12)),
        ],
        const SizedBox(height: 12),
        ElevatedButton(
          onPressed: _status == 'saving' ? null : _submit,
          child: Text(_status == 'saving'
              ? t('adminAccount.security.changingPassword')
              : t('adminAccount.security.changePasswordButton')),
        ),
      ],
    );
  }
}

/// E-posta değiştirme bölümü — tüm roller için ortak, web'deki ChangeEmailForm ile aynı.
class ChangeEmailSection extends StatefulWidget {
  const ChangeEmailSection({super.key});

  @override
  State<ChangeEmailSection> createState() => _ChangeEmailSectionState();
}

class _ChangeEmailSectionState extends State<ChangeEmailSection> {
  final _newEmailController = TextEditingController();
  final _passwordController = TextEditingController();
  final _codeController = TextEditingController();
  bool _confirmStep = false;
  String _status = '';
  String? _error;
  bool _changed = false;

  @override
  void dispose() {
    _newEmailController.dispose();
    _passwordController.dispose();
    _codeController.dispose();
    super.dispose();
  }

  Future<void> _requestChange() async {
    setState(() {
      _status = 'sending';
      _error = null;
    });
    try {
      await context.read<AuthStore>().authorizedPost('/users/me/email/request-change', body: {
        'newEmail': _newEmailController.text.trim(),
        'password': _passwordController.text,
      });
      setState(() {
        _status = '';
        _confirmStep = true;
      });
    } on ApiException catch (e) {
      setState(() {
        _status = '';
        _error = e.message;
      });
    } catch (_) {
      setState(() {
        _status = '';
        _error = context.read<LocaleStore>().t('adminAccount.changeEmail.requestFailed');
      });
    }
  }

  Future<void> _confirmChange() async {
    setState(() {
      _status = 'verifying';
      _error = null;
    });
    try {
      await context
          .read<AuthStore>()
          .authorizedPost('/users/me/email/confirm-change', body: {'code': _codeController.text.trim()});
      _newEmailController.clear();
      _passwordController.clear();
      _codeController.clear();
      setState(() {
        _status = '';
        _confirmStep = false;
        _changed = true;
      });
    } on ApiException catch (e) {
      setState(() {
        _status = '';
        _error = e.message;
      });
    } catch (_) {
      setState(() {
        _status = '';
        _error = context.read<LocaleStore>().t('adminAccount.changeEmail.confirmFailed');
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    return AccountSectionCard(
      title: t('adminAccount.changeEmail.heading'),
      children: _confirmStep
          ? [
              Text(t('adminAccount.changeEmail.confirmHint'), style: const TextStyle(color: AppColors.silver500, fontSize: 12)),
              const SizedBox(height: 12),
              TextField(
                controller: _codeController,
                maxLength: 6,
                decoration: InputDecoration(labelText: t('adminAccount.changeEmail.codeLabel')),
              ),
              if (_error != null) ...[
                const SizedBox(height: 8),
                Text(_error!, style: const TextStyle(color: AppColors.red400, fontSize: 12)),
              ],
              const SizedBox(height: 8),
              Row(
                children: [
                  ElevatedButton(
                    onPressed: _status == 'verifying' ? null : _confirmChange,
                    child: Text(_status == 'verifying'
                        ? t('adminAccount.changeEmail.verifying')
                        : t('adminAccount.changeEmail.verifyButton')),
                  ),
                  const SizedBox(width: 8),
                  TextButton(
                    onPressed: () => setState(() => _confirmStep = false),
                    child: Text(t('adminAccount.changeEmail.cancelButton')),
                  ),
                ],
              ),
            ]
          : [
              TextField(
                controller: _newEmailController,
                keyboardType: TextInputType.emailAddress,
                decoration: InputDecoration(labelText: t('adminAccount.changeEmail.newEmailLabel')),
              ),
              const SizedBox(height: 12),
              PasswordField(controller: _passwordController, labelText: t('adminAccount.changeEmail.passwordLabel')),
              if (_error != null) ...[
                const SizedBox(height: 8),
                Text(_error!, style: const TextStyle(color: AppColors.red400, fontSize: 12)),
              ],
              if (_changed) ...[
                const SizedBox(height: 8),
                Text(t('adminAccount.changeEmail.changed'), style: const TextStyle(color: Colors.green, fontSize: 12)),
              ],
              const SizedBox(height: 12),
              ElevatedButton(
                onPressed: _status == 'sending' ? null : _requestChange,
                child: Text(_status == 'sending'
                    ? t('adminAccount.changeEmail.sendingCode')
                    : t('adminAccount.changeEmail.sendCodeButton')),
              ),
            ],
    );
  }
}

/// Tüm cihazlardan çıkış — tüm roller için ortak.
class LogoutAllSection extends StatefulWidget {
  const LogoutAllSection({super.key});

  @override
  State<LogoutAllSection> createState() => _LogoutAllSectionState();
}

class _LogoutAllSectionState extends State<LogoutAllSection> {
  bool _isSubmitting = false;
  String? _error;

  Future<void> _submit() async {
    setState(() {
      _isSubmitting = true;
      _error = null;
    });
    try {
      await context.read<AuthStore>().authorizedPost('/users/me/logout-all');
      if (!mounted) return;
      await context.read<AuthStore>().logout();
      if (!mounted) return;
      Navigator.of(context).popUntil((route) => route.isFirst);
    } on ApiException catch (e) {
      setState(() {
        _isSubmitting = false;
        _error = e.message;
      });
    } catch (_) {
      setState(() {
        _isSubmitting = false;
        _error = context.read<LocaleStore>().t('adminAccount.logoutAll.failed');
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    return AccountSectionCard(
      title: t('adminAccount.logoutAll.heading'),
      children: [
        Text(t('adminAccount.logoutAll.hint'), style: const TextStyle(color: AppColors.silver500, fontSize: 12)),
        if (_error != null) ...[
          const SizedBox(height: 8),
          Text(_error!, style: const TextStyle(color: AppColors.red400, fontSize: 12)),
        ],
        const SizedBox(height: 12),
        OutlinedButton(
          onPressed: _isSubmitting ? null : _submit,
          child: Text(_isSubmitting ? t('adminAccount.logoutAll.loggingOut') : t('adminAccount.logoutAll.button')),
        ),
      ],
    );
  }
}
