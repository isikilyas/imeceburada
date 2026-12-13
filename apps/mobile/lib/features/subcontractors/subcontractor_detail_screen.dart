import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/api_client.dart';
import '../../core/auth_store.dart';
import '../../core/constants.dart';
import '../../core/locale_store.dart';
import '../../models/subcontractor.dart';
import '../../theme/app_theme.dart';
import '../../core/phone.dart';
import '../auth/login_screen.dart';
import '../../widgets/phone_call_button.dart';
import '../../widgets/whatsapp_contact_button.dart';
import '../../widgets/share_button.dart';

class SubcontractorDetailScreen extends StatefulWidget {
  final String id;
  const SubcontractorDetailScreen({super.key, required this.id});

  @override
  State<SubcontractorDetailScreen> createState() => _SubcontractorDetailScreenState();
}

class _SubcontractorDetailScreenState extends State<SubcontractorDetailScreen> {
  bool _isLoading = true;
  String? _error;
  SubcontractorDirectoryDetail? _subcontractor;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final auth = context.read<AuthStore>();
    if (!auth.isAuthenticated) {
      setState(() => _isLoading = false);
      return;
    }
    setState(() {
      _isLoading = true;
      _error = null;
    });
    try {
      final json = await auth.authorizedGet('/subcontractors/${widget.id}');
      setState(() => _subcontractor = SubcontractorDirectoryDetail.fromJson(json as Map<String, dynamic>));
    } on ApiException catch (e) {
      setState(() => _error = e.message);
    } catch (_) {
      setState(() => _error = context.read<LocaleStore>().t('subcontractors.connectionError'));
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _login() async {
    await Navigator.of(context).push(MaterialPageRoute(builder: (_) => const LoginScreen()));
    if (!mounted) return;
    if (context.read<AuthStore>().isAuthenticated) _load();
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    final isAuthenticated = context.watch<AuthStore>().isAuthenticated;
    final subcontractor = _subcontractor;
    return Scaffold(
      appBar: AppBar(
        title: Text(t('subcontractors.detail.title')),
        actions: [
          if (subcontractor != null)
            ShareButton(
              text: t('subcontractors.detail.shareText',
                  vars: {'companyName': subcontractor.companyName, 'city': subcontractor.city}),
              path: '/subcontractors/${widget.id}',
            ),
        ],
      ),
      body: !isAuthenticated
          ? Center(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      t('common.loginRequiredDetail'),
                      textAlign: TextAlign.center,
                      style: const TextStyle(color: AppColors.silver300),
                    ),
                    const SizedBox(height: 16),
                    ElevatedButton(onPressed: _login, child: Text(t('auth.loginButton'))),
                  ],
                ),
              ),
            )
          : _isLoading
              ? const Center(child: CircularProgressIndicator(color: AppColors.gold500))
              : _error != null
                  ? Center(child: Text(_error!, style: const TextStyle(color: AppColors.red400)))
                  : _buildContent(t),
    );
  }

  Widget _buildContent(String Function(String key, {Map<String, String>? vars}) t) {
    final subcontractor = _subcontractor;
    if (subcontractor == null) return const SizedBox.shrink();

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Text(subcontractor.companyName, style: Theme.of(context).textTheme.titleLarge?.copyWith(fontSize: 22)),
        const SizedBox(height: 4),
        Text(
          '${subcontractor.city}${subcontractor.district != null ? ' / ${subcontractor.district}' : ''}',
          style: const TextStyle(color: AppColors.silver500),
        ),
        if (subcontractor.tradeCategories.isNotEmpty) ...[
          const SizedBox(height: 12),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: subcontractor.tradeCategories
                .map(
                  (v) => Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(color: AppColors.ink800, borderRadius: BorderRadius.circular(20)),
                    child: Text(
                      tradeCategories.labelFor(v),
                      style: const TextStyle(color: AppColors.gold400, fontSize: 12),
                    ),
                  ),
                )
                .toList(),
          ),
        ],
        if (subcontractor.description != null && subcontractor.description!.isNotEmpty) ...[
          const SizedBox(height: 16),
          Text(subcontractor.description!, style: const TextStyle(color: AppColors.silver300, height: 1.4)),
        ],
        if (subcontractor.portfolioItems.isNotEmpty) ...[
          const SizedBox(height: 24),
          Text(t('portfolio.heading'), style: Theme.of(context).textTheme.titleLarge?.copyWith(fontSize: 18)),
          const SizedBox(height: 12),
          ...subcontractor.portfolioItems.map(
            (item) => Padding(
              padding: const EdgeInsets.only(bottom: 16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(item.title, style: const TextStyle(color: AppColors.silver300, fontWeight: FontWeight.w500)),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: item.photoUrls
                        .map(
                          (url) => ClipRRect(
                            borderRadius: BorderRadius.circular(8),
                            child: Image.network(
                              '${context.read<AuthStore>().apiOrigin}$url',
                              width: 90,
                              height: 90,
                              fit: BoxFit.cover,
                            ),
                          ),
                        )
                        .toList(),
                  ),
                ],
              ),
            ),
          ),
        ],
        if (subcontractor.phone != null) ...[
          const SizedBox(height: 20),
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(8),
              border: Border.all(color: AppColors.gold500.withValues(alpha: 0.4)),
              color: AppColors.ink900,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(t('subcontractors.detail.contactLabel'), style: const TextStyle(color: AppColors.silver500, fontSize: 12)),
                const SizedBox(height: 4),
                Text(maskPhone(subcontractor.phone!), style: const TextStyle(color: AppColors.gold400, fontSize: 16)),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    PhoneCallButton(phone: subcontractor.phone!),
                    WhatsAppContactButton(
                      phone: subcontractor.phone!,
                      message: t('subcontractors.detail.contactMessage',
                          vars: {'companyName': subcontractor.companyName}),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ] else ...[
          const SizedBox(height: 20),
          Text(
            subcontractor.phoneVisible
                ? t('subcontractors.detail.contactRestricted')
                : t('subcontractors.detail.noContact'),
            style: const TextStyle(color: AppColors.silver500, fontSize: 13),
          ),
        ],
      ],
    );
  }
}