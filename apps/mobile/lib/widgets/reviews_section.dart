import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../core/api_client.dart';
import '../core/auth_store.dart';
import '../core/locale_store.dart';
import '../models/review.dart';
import '../theme/app_theme.dart';
import 'star_rating_input.dart';

/// Bir başvurunun mesaj dizisinde gösterilen yorum bölümü — mevcut yorumlar +
/// (uygunsa) yorum bırakma formu. Web'deki ReviewsSection ile aynı.
class ReviewsSection extends StatefulWidget {
  final String applicationId;
  const ReviewsSection({super.key, required this.applicationId});

  @override
  State<ReviewsSection> createState() => _ReviewsSectionState();
}

class _ReviewsSectionState extends State<ReviewsSection> {
  ReviewsResponse? _data;
  int _rating = 0;
  final _commentController = TextEditingController();
  String? _error;
  bool _isSubmitting = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _commentController.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    try {
      final raw = await context.read<AuthStore>().authorizedGet('/applications/${widget.applicationId}/reviews');
      if (mounted) setState(() => _data = ReviewsResponse.fromJson(raw as Map<String, dynamic>));
    } catch (_) {
      // Sessizce yoksay — bölüm zaten opsiyonel, web'deki davranışla aynı.
    }
  }

  Future<void> _submit() async {
    if (_rating == 0) return;
    setState(() {
      _error = null;
      _isSubmitting = true;
    });
    try {
      final comment = _commentController.text.trim();
      await context.read<AuthStore>().authorizedPost('/applications/${widget.applicationId}/reviews', body: {
        'rating': _rating,
        if (comment.isNotEmpty) 'comment': comment,
      });
      _rating = 0;
      _commentController.clear();
      await _load();
    } on ApiException catch (e) {
      setState(() => _error = e.message);
    } catch (_) {
      setState(() => _error = context.read<LocaleStore>().t('reviews.submitFailed'));
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    final data = _data;
    if (data == null) return const SizedBox.shrink();

    return Container(
      margin: const EdgeInsets.only(top: 16),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: AppColors.ink800),
        color: AppColors.ink900,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(t('reviews.heading'), style: const TextStyle(color: AppColors.silver300, fontWeight: FontWeight.w600)),
          const SizedBox(height: 10),
          if (data.reviews.isEmpty)
            Text(t('reviews.noReviewsYet'), style: const TextStyle(color: AppColors.silver500, fontSize: 13)),
          ...data.reviews.map(
            (r) => Container(
              margin: const EdgeInsets.only(bottom: 8),
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(6),
                border: Border.all(color: AppColors.ink800),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      RichText(
                        text: TextSpan(
                          children: [
                            TextSpan(text: '★' * r.rating, style: const TextStyle(color: AppColors.gold400)),
                            TextSpan(text: '★' * (5 - r.rating), style: const TextStyle(color: AppColors.ink700)),
                          ],
                        ),
                      ),
                      Text(
                        r.isMine ? t('reviews.yourReview') : t('reviews.theirReview'),
                        style: const TextStyle(color: AppColors.silver500, fontSize: 11),
                      ),
                    ],
                  ),
                  if (r.comment != null && r.comment!.isNotEmpty) ...[
                    const SizedBox(height: 4),
                    Text(r.comment!, style: const TextStyle(color: AppColors.silver300, fontSize: 13)),
                  ],
                ],
              ),
            ),
          ),
          if (data.canReview) ...[
            const Divider(height: 24, color: AppColors.ink800),
            Text(t('reviews.leaveReviewHint'), style: const TextStyle(color: AppColors.silver500, fontSize: 12)),
            const SizedBox(height: 8),
            Text(t('reviews.ratingLabel'), style: const TextStyle(color: AppColors.silver400, fontSize: 12)),
            StarRatingInput(value: _rating, onChanged: (v) => setState(() => _rating = v)),
            const SizedBox(height: 4),
            TextField(
              controller: _commentController,
              minLines: 2,
              maxLines: 3,
              decoration: InputDecoration(labelText: t('reviews.commentLabel')),
            ),
            const SizedBox(height: 8),
            if (_error != null) ...[
              Text(_error!, style: const TextStyle(color: AppColors.red400, fontSize: 12)),
              const SizedBox(height: 8),
            ],
            ElevatedButton(
              onPressed: (_isSubmitting || _rating == 0) ? null : _submit,
              child: Text(_isSubmitting ? t('reviews.submittingButton') : t('reviews.submitButton')),
            ),
          ],
        ],
      ),
    );
  }
}
