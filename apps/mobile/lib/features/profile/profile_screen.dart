import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../core/auth_store.dart';
import '../../core/locale_store.dart';
import '../../theme/app_theme.dart';
import '../auth/login_screen.dart';
import '../auth/register_screen.dart';
import '../jobs/my_applications_screen.dart';
import '../jobs/company_jobs_screen.dart';
import '../candidates/candidate_directory_screen.dart';
import '../cost_estimator/cost_estimator_screen.dart';
import '../material_listings/supplier_dashboard_screen.dart';
import '../membership/membership_screen.dart';
import '../subcontractors/subcontractor_dashboard_screen.dart';
import '../subcontractors/subcontractor_directory_screen.dart';
import '../equipment/equipment_mine_screen.dart';
import '../favorites/favorites_screen.dart';
import '../messages/conversations_screen.dart';
import '../../widgets/password_field.dart';
import '../../core/api_client.dart';
import '../attendance/attendance_reminder_settings_screen.dart';
import 'candidate_profile_screen.dart';
import 'company_profile_screen.dart';
import 'admin_account_screen.dart';

const Map<String, String> _roleLabelKeys = {
  'CANDIDATE': 'profile.roleCandidate',
  'COMPANY': 'profile.roleCompany',
  'SUPPLIER': 'profile.roleSupplier',
  'SUBCONTRACTOR': 'profile.roleSubcontractor',
  'ADMIN': 'profile.roleAdmin',
};

/// VKN/belge doğrulama Faz 2'nin sonraki bir adımında eklenecek.
class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthStore>();
    final user = auth.user;
    final t = context.watch<LocaleStore>().t;

    return Scaffold(
      appBar: AppBar(title: Text(t('profile.title'))),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (user == null) ...[
              Text(
                t('profile.loginPrompt'),
                style: const TextStyle(color: AppColors.silver500),
              ),
              const SizedBox(height: 20),
              ElevatedButton(
                onPressed: () => Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const LoginScreen())),
                child: Text(t('profile.loginButton')),
              ),
              const SizedBox(height: 12),
              OutlinedButton(
                onPressed: () => Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const RegisterScreen())),
                child: Text(t('profile.registerButton')),
              ),
            ] else ...[
              const Icon(Icons.account_circle,
                  color: AppColors.gold500, size: 64),
              const SizedBox(height: 12),
              Text(user.email,
                  style: const TextStyle(
                      color: AppColors.silver300, fontSize: 16)),
              const SizedBox(height: 4),
              Text(
                _roleLabelKeys[user.role] != null
                    ? t(_roleLabelKeys[user.role]!)
                    : user.role,
                style: const TextStyle(color: AppColors.silver500),
              ),
              const SizedBox(height: 24),
              if (user.role == 'CANDIDATE') ...[
                OutlinedButton(
                  onPressed: () => Navigator.of(context).push(MaterialPageRoute(
                      builder: (_) => const CandidateProfileScreen())),
                  child: Text(t('profile.editProfileButton')),
                ),
                const SizedBox(height: 12),
                OutlinedButton(
                  onPressed: () => Navigator.of(context).push(MaterialPageRoute(
                      builder: (_) => const MyApplicationsScreen())),
                  child: Text(t('profile.myApplicationsButton')),
                ),
              ],
              if (user.role == 'COMPANY') ...[
                OutlinedButton(
                  onPressed: () => Navigator.of(context).push(MaterialPageRoute(
                      builder: (_) => const CompanyProfileScreen())),
                  child: Text(t('profile.companyProfileButton')),
                ),
                const SizedBox(height: 12),
                OutlinedButton(
                  onPressed: () => Navigator.of(context).push(MaterialPageRoute(
                      builder: (_) => const CompanyJobsScreen())),
                  child: Text(t('profile.myListingsButton')),
                ),
                const SizedBox(height: 12),
                OutlinedButton(
                  onPressed: () => Navigator.of(context).push(MaterialPageRoute(
                      builder: (_) => const CandidateDirectoryScreen())),
                  child: Text(t('profile.candidateDirectoryButton')),
                ),
                const SizedBox(height: 12),
                OutlinedButton(
                  onPressed: () => Navigator.of(context).push(MaterialPageRoute(
                      builder: (_) => const SubcontractorDirectoryScreen())),
                  child: Text(t('profile.subcontractorDirectoryButton')),
                ),
                const SizedBox(height: 12),
                OutlinedButton(
                  onPressed: () => Navigator.of(context).push(MaterialPageRoute(
                      builder: (_) => const MembershipScreen())),
                  child: Text(t('profile.membershipButton')),
                ),
                const SizedBox(height: 12),
                OutlinedButton(
                  onPressed: () => Navigator.of(context).push(MaterialPageRoute(
                      builder: (_) => const CostEstimatorScreen())),
                  child: Text(t('costEstimator.title')),
                ),
              ],
              if (user.role == 'SUPPLIER')
                OutlinedButton(
                  onPressed: () => Navigator.of(context).push(MaterialPageRoute(
                      builder: (_) => const SupplierDashboardScreen())),
                  child: Text(t('profile.supplierPanelButton')),
                ),
              if (user.role == 'SUBCONTRACTOR') ...[
                OutlinedButton(
                  onPressed: () => Navigator.of(context).push(MaterialPageRoute(
                      builder: (_) => const SubcontractorDashboardScreen())),
                  child: Text(t('profile.subcontractorPanelButton')),
                ),
                const SizedBox(height: 12),
                OutlinedButton(
                  onPressed: () => Navigator.of(context).push(MaterialPageRoute(
                      builder: (_) => const MyApplicationsScreen())),
                  child: Text(t('profile.myApplicationsButton')),
                ),
              ],
              if (user.role == 'ADMIN')
                OutlinedButton(
                  onPressed: () => Navigator.of(context).push(MaterialPageRoute(
                      builder: (_) => const AdminAccountScreen())),
                  child: Text(t('profile.adminPanelButton')),
                ),
              if (user.role == 'CANDIDATE' || user.role == 'COMPANY' || user.role == 'SUBCONTRACTOR') ...[
                const SizedBox(height: 12),
                OutlinedButton(
                  onPressed: () => Navigator.of(context).push(MaterialPageRoute(
                      builder: (_) => const ConversationsScreen())),
                  child: Text(t('messages.title')),
                ),
                const SizedBox(height: 12),
                OutlinedButton(
                  onPressed: () => Navigator.of(context).push(MaterialPageRoute(
                      builder: (_) => const AttendanceReminderSettingsScreen())),
                  child: Text(t('attendance.reminderSettingsMenuButton')),
                ),
              ],
              const SizedBox(height: 12),
              OutlinedButton(
                onPressed: () => Navigator.of(context).push(MaterialPageRoute(
                    builder: (_) => const EquipmentMineScreen())),
                child: Text(t('profile.myEquipmentListingsButton')),
              ),
              const SizedBox(height: 12),
              OutlinedButton(
                onPressed: () => Navigator.of(context).push(MaterialPageRoute(
                    builder: (_) => const FavoritesScreen())),
                child: Text(t('favorites.title')),
              ),
              const SizedBox(height: 16),
              Text(
                t('profile.verificationComingSoon'),
                style:
                    const TextStyle(color: AppColors.silver500, fontSize: 13),
              ),
              const Spacer(),
              TextButton(
                onPressed: () => launchUrl(
                  Uri.parse('https://imeceburada.com/privacy'),
                  mode: LaunchMode.externalApplication,
                ),
                child: Text(t('profile.privacyPolicyButton')),
              ),
              const SizedBox(height: 8),
              OutlinedButton(
                onPressed: () => context.read<AuthStore>().logout(),
                child: Text(t('profile.logoutButton')),
              ),
              const SizedBox(height: 8),
              TextButton(
                onPressed: () => showDialog(
                  context: context,
                  builder: (_) => const _DeleteAccountDialog(),
                ),
                style: TextButton.styleFrom(foregroundColor: AppColors.red400),
                child: Text(t('profile.deleteAccountButton')),
              ),
            ],
          ],
        ),
      ),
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
