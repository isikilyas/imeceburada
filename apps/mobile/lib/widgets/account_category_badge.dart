import 'package:flutter/material.dart';
import '../core/constants.dart';
import '../theme/app_theme.dart';

/// Kayıt sırasında seçilen üyelik türünü salt-okunur gösteren rozet —
/// web'deki accountCategoryBadgeLabel ile aynı amaçla, kayıt sonrası
/// değiştirilemez.
class AccountCategoryBadge extends StatelessWidget {
  final String category;

  const AccountCategoryBadge({super.key, required this.category});

  @override
  Widget build(BuildContext context) {
    return Align(
      alignment: Alignment.centerLeft,
      child: Container(
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
        decoration: BoxDecoration(
          color: AppColors.ink900,
          borderRadius: BorderRadius.circular(999),
          border: Border.all(color: AppColors.ink700),
        ),
        child: Text(
          accountCategoryLabel(category),
          style: const TextStyle(color: AppColors.silver400, fontSize: 12, fontWeight: FontWeight.w600),
        ),
      ),
    );
  }
}
