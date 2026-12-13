import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/api_client.dart';
import '../../core/auth_store.dart';
import '../../core/constants.dart';
import '../../core/locale_store.dart';
import '../../models/job.dart';
import '../../theme/app_theme.dart';
import '../auth/login_screen.dart';
import '../../widgets/favorite_toggle_button.dart';
import '../../widgets/share_button.dart';
import '../../widgets/star_rating.dart';
import '../../widgets/verified_badge.dart';

class JobDetailScreen extends StatefulWidget {
  final String id;
  const JobDetailScreen({super.key, required this.id});

  @override
  State<JobDetailScreen> createState() => _JobDetailScreenState();
}

class _JobDetailScreenState extends State<JobDetailScreen> {
  bool _isLoading = true;
  String? _error;
  JobPosting? _job;

  bool _isApplying = false;
  bool _applied = false;
  String? _applyError;
  final _expectedWageController = TextEditingController();

  @override
  void dispose() {
    _expectedWageController.dispose();
    super.dispose();
  }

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
      final json = await auth.authorizedGet('/jobs/${widget.id}');
      setState(() => _job = JobPosting.fromJson(json as Map<String, dynamic>));
    } on ApiException catch (e) {
      setState(() => _error = e.message);
    } catch (_) {
      setState(() => _error = context.read<LocaleStore>().t('jobs.connectionError'));
    } finally {
      setState(() => _isLoading = false);
    }
  }

  Future<void> _login() async {
    await Navigator.of(context).push(MaterialPageRoute(builder: (_) => const LoginScreen()));
    if (!mounted) return;
    if (context.read<AuthStore>().isAuthenticated) _load();
  }

  Future<void> _apply() async {
    setState(() {
      _isApplying = true;
      _applyError = null;
    });
    try {
      final expectedWage = int.tryParse(_expectedWageController.text.trim());
      await context.read<AuthStore>().authorizedPost('/applications', body: {
        'jobId': widget.id,
        if (expectedWage != null) 'expectedWage': expectedWage,
      });
      setState(() => _applied = true);
    } on ApiException catch (e) {
      setState(() => _applyError = e.message);
    } catch (_) {
      setState(() => _applyError = context.read<LocaleStore>().t('jobs.applyFailed'));
    } finally {
      if (mounted) setState(() => _isApplying = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final job = _job;
    final isAuthenticated = context.watch<AuthStore>().isAuthenticated;
    final user = context.watch<AuthStore>().user;
    final t = context.watch<LocaleStore>().t;
    final isCandidateListing = job == null || job.listingType == 'PERSONNEL' || job.listingType == 'TEAM';
    final canApply = user?.role == (isCandidateListing ? 'CANDIDATE' : 'SUBCONTRACTOR');

    return Scaffold(
      appBar: AppBar(
        title: Text(t('jobs.detail.title')),
        actions: [
          if (job != null) ...[
            FavoriteToggleButton(listingType: 'JOB', listingId: job.id),
            ShareButton(
              text: t('jobs.detail.shareText', vars: {
                'title': job.title,
                'company': job.companyName,
                'city': job.city,
              }),
              path: '/jobs/${job.id}',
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
                      t('jobs.detail.loginRequired'),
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
              : job == null
                  ? const SizedBox.shrink()
                  : ListView(
                      padding: const EdgeInsets.all(16),
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                          decoration:
                              BoxDecoration(color: AppColors.ink800, borderRadius: BorderRadius.circular(20)),
                          child: Text(
                            tradeCategories.labelFor(job.tradeCategory),
                            style: const TextStyle(color: AppColors.gold400, fontSize: 12),
                          ),
                        ),
                        const SizedBox(height: 10),
                        Text(job.title, style: Theme.of(context).textTheme.titleLarge?.copyWith(fontSize: 22)),
                        const SizedBox(height: 4),
                        Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Text(job.companyName, style: const TextStyle(color: AppColors.silver500)),
                            if (job.companyVerified) const Padding(padding: EdgeInsets.only(left: 4), child: VerifiedBadge()),
                          ],
                        ),
                        if (job.averageRating != null) ...[
                          const SizedBox(height: 4),
                          StarRating(averageRating: job.averageRating, reviewCount: job.reviewCount, fontSize: 13),
                        ],
                        const SizedBox(height: 8),
                        Text(
                          '${job.city} · ${employmentTypes.labelFor(job.employmentType)}'
                          '${(job.salaryMin != null || job.salaryMax != null) ? ' · ${job.salaryMin ?? "?"} - ${job.salaryMax ?? "?"} ₺' : ''}',
                          style: const TextStyle(color: AppColors.silver500),
                        ),
                        const SizedBox(height: 16),
                        Text(job.description, style: const TextStyle(color: AppColors.silver300, height: 1.4)),
                        if (job.companyPortfolioItems.isNotEmpty) ...[
                          const SizedBox(height: 24),
                          Text(t('portfolio.heading'), style: Theme.of(context).textTheme.titleLarge?.copyWith(fontSize: 18)),
                          const SizedBox(height: 12),
                          ...job.companyPortfolioItems.map(
                            (item) => Padding(
                              padding: const EdgeInsets.only(bottom: 16),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(item.title,
                                      style: const TextStyle(color: AppColors.silver300, fontWeight: FontWeight.w500)),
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
                        const SizedBox(height: 24),
                        if (user != null && !canApply)
                          Text(
                            isCandidateListing
                                ? t('jobs.detail.candidateOnlyNotice')
                                : t('jobs.detail.subcontractorOnlyNotice'),
                            style: const TextStyle(color: AppColors.silver500),
                          )
                        else if (_applied)
                          Text(t('jobs.detail.applied'), style: const TextStyle(color: AppColors.green400))
                        else ...[
                          TextField(
                            controller: _expectedWageController,
                            keyboardType: TextInputType.number,
                            decoration: InputDecoration(labelText: t('jobs.detail.expectedWageLabel')),
                          ),
                          const SizedBox(height: 12),
                          ElevatedButton(
                            onPressed: _isApplying ? null : _apply,
                            child: Text(_isApplying ? t('jobs.detail.submitting') : t('jobs.detail.apply')),
                          ),
                          if (_applyError != null) ...[
                            const SizedBox(height: 8),
                            Text(_applyError!, style: const TextStyle(color: AppColors.red400)),
                          ],
                        ],
                      ],
                    ),
    );
  }
}