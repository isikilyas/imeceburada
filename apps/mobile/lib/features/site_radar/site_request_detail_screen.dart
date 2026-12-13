import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import 'package:provider/provider.dart';
import '../../core/api_client.dart';
import '../../core/auth_store.dart';
import '../../core/constants.dart';
import '../../core/locale_store.dart';
import '../../models/site_request.dart';
import '../../theme/app_theme.dart';
import '../auth/login_screen.dart';
import '../../widgets/favorite_toggle_button.dart';
import '../../widgets/share_button.dart';

class SiteRequestDetailScreen extends StatefulWidget {
  final String id;
  const SiteRequestDetailScreen({super.key, required this.id});

  @override
  State<SiteRequestDetailScreen> createState() => _SiteRequestDetailScreenState();
}

class _SiteRequestDetailScreenState extends State<SiteRequestDetailScreen> {
  final _messageController = TextEditingController();

  bool _isLoading = true;
  String? _error;
  SiteRequest? _request;

  bool _isResponding = false;
  bool _responded = false;
  String? _respondError;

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
      final json = await auth.authorizedGet('/site-requests/${widget.id}');
      setState(() => _request = SiteRequest.fromJson(json as Map<String, dynamic>));
    } on ApiException catch (e) {
      setState(() => _error = e.message);
    } catch (_) {
      setState(() => _error = context.read<LocaleStore>().t('siteRadar.connectionError'));
    } finally {
      setState(() => _isLoading = false);
    }
  }

  Future<void> _login() async {
    await Navigator.of(context).push(MaterialPageRoute(builder: (_) => const LoginScreen()));
    if (!mounted) return;
    if (context.read<AuthStore>().isAuthenticated) _load();
  }

  Future<void> _respond() async {
    setState(() {
      _isResponding = true;
      _respondError = null;
    });
    try {
      final message = _messageController.text.trim();
      await context.read<AuthStore>().authorizedPost(
        '/site-requests/${widget.id}/responses',
        body: {if (message.isNotEmpty) 'message': message},
      );
      setState(() => _responded = true);
    } on ApiException catch (e) {
      setState(() => _respondError = e.message);
    } catch (_) {
      setState(() => _respondError = context.read<LocaleStore>().t('siteRadar.detail.respondError'));
    } finally {
      if (mounted) setState(() => _isResponding = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    final isAuthenticated = context.watch<AuthStore>().isAuthenticated;
    final request = _request;
    return Scaffold(
      appBar: AppBar(
        title: Text(t('siteRadar.detail.title')),
        actions: [
          if (request != null) ...[
            FavoriteToggleButton(listingType: 'SITE_REQUEST', listingId: request.id),
            ShareButton(
              text: t('siteRadar.detail.shareText', vars: {'title': request.title, 'city': request.city}),
              path: '/site-radar/${request.id}',
            ),
          ],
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
                  : request == null
                      ? const SizedBox.shrink()
                      : _buildContent(request, t),
    );
  }

  Widget _buildContent(SiteRequest request, String Function(String key, {Map<String, String>? vars}) t) {
    final kindLabel = request.requestType == 'WORKER' || request.requestType == 'SUBCONTRACTOR'
        ? tradeCategories.labelFor(request.tradeCategory ?? '')
        : request.requestType == 'MATERIAL'
            ? materialCategoryItems.labelFor(request.materialCategory ?? '')
            : equipmentTypes.labelFor(request.equipmentType ?? '');
    final location = request.district != null ? '${request.city} / ${request.district}' : request.city;
    final isOwner = context.watch<AuthStore>().user?.id == request.createdById;

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
          decoration: BoxDecoration(color: AppColors.ink800, borderRadius: BorderRadius.circular(20)),
          child: Text(kindLabel, style: const TextStyle(color: AppColors.gold400, fontSize: 12)),
        ),
        const SizedBox(height: 10),
        Text(request.title, style: Theme.of(context).textTheme.titleLarge?.copyWith(fontSize: 22)),
        const SizedBox(height: 4),
        Text(
          t('siteRadar.detail.meta', vars: {
            'name': request.createdByName,
            'location': location,
            'count': request.neededCount.toString(),
          }),
          style: const TextStyle(color: AppColors.silver500),
        ),
        const SizedBox(height: 16),
        Text(request.description, style: const TextStyle(color: AppColors.silver300, height: 1.4)),
        const SizedBox(height: 16),
        ClipRRect(
          borderRadius: BorderRadius.circular(8),
          child: SizedBox(
            height: 180,
            child: FlutterMap(
              options: MapOptions(
                initialCenter: LatLng(request.latitude, request.longitude),
                initialZoom: 12,
              ),
              children: [
                TileLayer(
                  urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                  userAgentPackageName: 'com.imeceburada.app',
                ),
                MarkerLayer(markers: [
                  Marker(
                    point: LatLng(request.latitude, request.longitude),
                    width: 40,
                    height: 40,
                    child: const Icon(Icons.location_on, color: AppColors.gold500, size: 36),
                  ),
                ]),
              ],
            ),
          ),
        ),
        const SizedBox(height: 20),
        if (isOwner)
          Text(t('siteRadar.detail.ownerResponses', vars: {'count': request.responseCount.toString()}),
              style: const TextStyle(color: AppColors.silver500))
        else if (_responded)
          Text(t('siteRadar.detail.responseSent'), style: const TextStyle(color: AppColors.green400))
        else ...[
          TextField(
            controller: _messageController,
            maxLines: 2,
            decoration: InputDecoration(labelText: t('siteRadar.detail.messageLabel')),
          ),
          const SizedBox(height: 10),
          if (_respondError != null) ...[
            Text(_respondError!, style: const TextStyle(color: AppColors.red400)),
            const SizedBox(height: 8),
          ],
          ElevatedButton(
            onPressed: _isResponding ? null : _respond,
            child: Text(_isResponding ? t('siteRadar.detail.sending') : t('siteRadar.detail.respond')),
          ),
        ],
      ],
    );
  }
}
