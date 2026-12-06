import 'package:flutter/material.dart';
import '../theme/app_theme.dart';

/// Yorum formunda 1-5 arası dokunulabilir yıldız seçici. Web'deki
/// StarRatingInput ile aynı.
class StarRatingInput extends StatelessWidget {
  final int value;
  final ValueChanged<int> onChanged;

  const StarRatingInput({super.key, required this.value, required this.onChanged});

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: List.generate(5, (i) {
        final star = i + 1;
        return IconButton(
          onPressed: () => onChanged(star),
          icon: Icon(
            star <= value ? Icons.star : Icons.star_border,
            color: star <= value ? AppColors.gold400 : AppColors.ink700,
          ),
          padding: const EdgeInsets.all(2),
          constraints: const BoxConstraints(minWidth: 32, minHeight: 32),
        );
      }),
    );
  }
}
