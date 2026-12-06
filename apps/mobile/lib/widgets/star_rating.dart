import 'package:flutter/material.dart';
import '../theme/app_theme.dart';

/// Salt-okunur yıldız gösterimi — ortalama puan + yorum sayısı. averageRating
/// null/yorum yoksa hiçbir şey göstermez. Web'deki StarRating ile aynı.
class StarRating extends StatelessWidget {
  final double? averageRating;
  final int? reviewCount;
  final double fontSize;

  const StarRating({super.key, this.averageRating, this.reviewCount, this.fontSize = 12});

  @override
  Widget build(BuildContext context) {
    if (averageRating == null || reviewCount == null || reviewCount == 0) return const SizedBox.shrink();
    final rounded = averageRating!.round().clamp(0, 5);
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        RichText(
          text: TextSpan(
            style: TextStyle(fontSize: fontSize),
            children: [
              TextSpan(text: '★' * rounded, style: const TextStyle(color: AppColors.gold400)),
              TextSpan(text: '★' * (5 - rounded), style: const TextStyle(color: AppColors.ink700)),
            ],
          ),
        ),
        const SizedBox(width: 4),
        Text(
          '${averageRating!.toStringAsFixed(1)} ($reviewCount)',
          style: TextStyle(color: AppColors.silver500, fontSize: fontSize),
        ),
      ],
    );
  }
}
