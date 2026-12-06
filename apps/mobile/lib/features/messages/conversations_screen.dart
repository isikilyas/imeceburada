import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/auth_store.dart';
import '../../core/locale_store.dart';
import '../../models/message.dart';
import '../../theme/app_theme.dart';
import '../auth/login_screen.dart';
import 'message_thread_screen.dart';

class ConversationsScreen extends StatefulWidget {
  const ConversationsScreen({super.key});

  @override
  State<ConversationsScreen> createState() => _ConversationsScreenState();
}

class _ConversationsScreenState extends State<ConversationsScreen> {
  bool _isLoading = true;
  String? _error;
  List<ConversationSummary> _conversations = [];

  @override
  void initState() {
    super.initState();
    final user = context.read<AuthStore>().user;
    if (user != null && _isAllowedRole(user.role)) _load();
  }

  bool _isAllowedRole(String role) => role == 'CANDIDATE' || role == 'COMPANY' || role == 'SUBCONTRACTOR';

  Future<void> _load() async {
    setState(() {
      _isLoading = true;
      _error = null;
    });
    try {
      final raw = await context.read<AuthStore>().authorizedGet('/conversations');
      final items = (raw as List).map((e) => ConversationSummary.fromJson(e as Map<String, dynamic>)).toList();
      setState(() => _conversations = items);
    } catch (_) {
      setState(() => _error = context.read<LocaleStore>().t('messages.loadFailed'));
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    final user = context.watch<AuthStore>().user;

    return Scaffold(
      appBar: AppBar(title: Text(t('messages.title'))),
      body: user == null
          ? _LoginPrompt(t: t)
          : !_isAllowedRole(user.role)
              ? Center(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Text(t('messages.roleNotAllowed'), style: const TextStyle(color: AppColors.silver500)),
                  ),
                )
              : RefreshIndicator(
                  onRefresh: _load,
                  color: AppColors.gold500,
                  child: _isLoading
                      ? const Center(child: CircularProgressIndicator(color: AppColors.gold500))
                      : _error != null
                          ? Center(child: Text(_error!, style: const TextStyle(color: AppColors.red400)))
                          : _conversations.isEmpty
                              ? Center(
                                  child: Text(t('messages.empty'), style: const TextStyle(color: AppColors.silver500)))
                              : ListView.separated(
                                  padding: const EdgeInsets.all(16),
                                  itemCount: _conversations.length,
                                  separatorBuilder: (_, __) => const SizedBox(height: 8),
                                  itemBuilder: (context, i) {
                                    final c = _conversations[i];
                                    final otherName = user.role == 'COMPANY' ? c.applicantName : c.companyName;
                                    return Card(
                                      margin: EdgeInsets.zero,
                                      child: ListTile(
                                        title: Text(otherName, style: Theme.of(context).textTheme.titleMedium),
                                        subtitle: Column(
                                          crossAxisAlignment: CrossAxisAlignment.start,
                                          children: [
                                            Text(c.jobTitle, style: const TextStyle(color: AppColors.silver500, fontSize: 12)),
                                            if (c.lastMessageBody != null)
                                              Text(
                                                c.lastMessageBody!,
                                                maxLines: 1,
                                                overflow: TextOverflow.ellipsis,
                                                style: const TextStyle(color: AppColors.silver400, fontSize: 13),
                                              ),
                                          ],
                                        ),
                                        trailing: c.unreadCount > 0
                                            ? Container(
                                                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                                                decoration: BoxDecoration(
                                                  color: AppColors.gold500,
                                                  borderRadius: BorderRadius.circular(20),
                                                ),
                                                child: Text(
                                                  t('messages.unreadBadge', vars: {'count': c.unreadCount.toString()}),
                                                  style: const TextStyle(
                                                      color: AppColors.ink950, fontSize: 11, fontWeight: FontWeight.w600),
                                                ),
                                              )
                                            : null,
                                        onTap: () => Navigator.of(context).push(
                                          MaterialPageRoute(
                                            builder: (_) => MessageThreadScreen(applicationId: c.applicationId),
                                          ),
                                        ),
                                      ),
                                    );
                                  },
                                ),
                ),
    );
  }
}

class _LoginPrompt extends StatelessWidget {
  final String Function(String key, {Map<String, String>? vars}) t;
  const _LoginPrompt({required this.t});

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(t('messages.loginRequired'), style: const TextStyle(color: AppColors.silver500)),
            const SizedBox(height: 12),
            ElevatedButton(
              onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const LoginScreen())),
              child: Text(t('profile.loginButton')),
            ),
          ],
        ),
      ),
    );
  }
}
