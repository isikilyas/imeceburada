import 'dart:async';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/api_client.dart';
import '../../core/auth_store.dart';
import '../../core/locale_store.dart';
import '../../models/application.dart';
import '../../models/message.dart';
import '../../theme/app_theme.dart';
import '../../widgets/reviews_section.dart';

/// Bir başvurunun mesaj dizisi — web'deki /messages/[applicationId] ile aynı:
/// 5 saniyede bir mesajları tazeler, açılışta okundu işaretler, başvuru
/// kabul edildiyse altında yorum bölümünü gösterir.
class MessageThreadScreen extends StatefulWidget {
  final String applicationId;
  const MessageThreadScreen({super.key, required this.applicationId});

  @override
  State<MessageThreadScreen> createState() => _MessageThreadScreenState();
}

class _MessageThreadScreenState extends State<MessageThreadScreen> {
  bool _isLoading = true;
  String? _error;
  List<ChatMessage> _messages = [];
  JobApplication? _application;
  final _draftController = TextEditingController();
  bool _isSending = false;
  String? _sendError;
  Timer? _pollTimer;
  final _scrollController = ScrollController();

  @override
  void initState() {
    super.initState();
    _loadThread();
    _loadApplication();
    _markRead();
    _pollTimer = Timer.periodic(const Duration(seconds: 5), (_) => _loadThread(silent: true));
  }

  @override
  void dispose() {
    _pollTimer?.cancel();
    _draftController.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  Future<void> _loadThread({bool silent = false}) async {
    if (!silent) setState(() => _isLoading = true);
    try {
      final raw = await context.read<AuthStore>().authorizedGet('/applications/${widget.applicationId}/messages');
      final items = (raw as List).map((e) => ChatMessage.fromJson(e as Map<String, dynamic>)).toList();
      if (mounted) {
        setState(() {
          _messages = items;
          _error = null;
        });
        _scrollToBottom();
      }
    } catch (_) {
      if (!silent && mounted) setState(() => _error = context.read<LocaleStore>().t('messages.loadFailed'));
    } finally {
      if (!silent && mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _loadApplication() async {
    try {
      final raw = await context.read<AuthStore>().authorizedGet('/applications/${widget.applicationId}');
      if (mounted) setState(() => _application = JobApplication.fromJson(raw as Map<String, dynamic>));
    } catch (_) {
      // Sessizce yoksay — sadece yorum bölümünün görünürlüğü için kullanılıyor.
    }
  }

  Future<void> _markRead() async {
    try {
      await context.read<AuthStore>().authorizedPost('/applications/${widget.applicationId}/messages/read');
    } catch (_) {
      // Sessizce yoksay.
    }
  }

  void _scrollToBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollController.hasClients) {
        _scrollController.animateTo(
          _scrollController.position.maxScrollExtent,
          duration: const Duration(milliseconds: 250),
          curve: Curves.easeOut,
        );
      }
    });
  }

  Future<void> _send() async {
    final body = _draftController.text.trim();
    if (body.isEmpty) return;
    setState(() {
      _isSending = true;
      _sendError = null;
    });
    try {
      await context.read<AuthStore>().authorizedPost(
            '/applications/${widget.applicationId}/messages',
            body: {'body': body},
          );
      _draftController.clear();
      await _loadThread();
    } on ApiException catch (e) {
      setState(() => _sendError = e.message);
    } catch (_) {
      setState(() => _sendError = context.read<LocaleStore>().t('messages.sendFailed'));
    } finally {
      if (mounted) setState(() => _isSending = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;

    return Scaffold(
      appBar: AppBar(title: Text(t('messages.title'))),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator(color: AppColors.gold500))
          : _error != null
              ? Center(child: Text(_error!, style: const TextStyle(color: AppColors.red400)))
              : Column(
                  children: [
                    Expanded(
                      child: ListView(
                        controller: _scrollController,
                        padding: const EdgeInsets.all(16),
                        children: [
                          if (_messages.isEmpty)
                            Padding(
                              padding: const EdgeInsets.symmetric(vertical: 24),
                              child: Text(t('messages.noMessagesInThread'),
                                  style: const TextStyle(color: AppColors.silver500, fontSize: 13)),
                            ),
                          ..._messages.map((m) => Align(
                                alignment: m.isMine ? Alignment.centerRight : Alignment.centerLeft,
                                child: Container(
                                  margin: const EdgeInsets.only(bottom: 8),
                                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                                  constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width * 0.75),
                                  decoration: BoxDecoration(
                                    color: m.isMine ? AppColors.gold500 : null,
                                    border: m.isMine ? null : Border.all(color: AppColors.ink700),
                                    borderRadius: BorderRadius.circular(10),
                                  ),
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        m.body,
                                        style: TextStyle(
                                          color: m.isMine ? AppColors.ink950 : AppColors.silver300,
                                          fontSize: 14,
                                        ),
                                      ),
                                      const SizedBox(height: 2),
                                      Text(
                                        _formatTime(m.createdAt),
                                        style: TextStyle(
                                          color: m.isMine ? AppColors.ink800 : AppColors.silver500,
                                          fontSize: 11,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              )),
                          if (_application?.status == 'ACCEPTED')
                            ReviewsSection(applicationId: widget.applicationId),
                        ],
                      ),
                    ),
                    SafeArea(
                      top: false,
                      child: Padding(
                        padding: const EdgeInsets.all(12),
                        child: Column(
                          children: [
                            if (_sendError != null) ...[
                              Text(_sendError!, style: const TextStyle(color: AppColors.red400, fontSize: 12)),
                              const SizedBox(height: 6),
                            ],
                            Row(
                              children: [
                                Expanded(
                                  child: TextField(
                                    controller: _draftController,
                                    decoration: InputDecoration(hintText: t('messages.placeholder')),
                                    onSubmitted: (_) => _send(),
                                  ),
                                ),
                                const SizedBox(width: 8),
                                ElevatedButton(
                                  onPressed: _isSending ? null : _send,
                                  child: Text(_isSending ? t('messages.sendingButton') : t('messages.sendButton')),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
    );
  }

  String _formatTime(String iso) {
    final dt = DateTime.tryParse(iso)?.toLocal();
    if (dt == null) return '';
    final hh = dt.hour.toString().padLeft(2, '0');
    final mm = dt.minute.toString().padLeft(2, '0');
    return '${dt.day}.${dt.month}.${dt.year} $hh:$mm';
  }
}
