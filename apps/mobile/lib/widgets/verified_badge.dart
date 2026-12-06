import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../core/locale_store.dart';
import '../theme/app_theme.dart';

/// Telefonu doğrulanmış firma/tedarikçi/taşeron için altın onay mührü —
/// web'deki VerifiedBadge ile aynı anlamı taşır.
class VerifiedBadge extends StatelessWidget {
  const VerifiedBadge({super.key, this.size = 14});

  final double size;

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    return Tooltip(
      message: t('formComponents.verifiedBadge.title'),
      child: Icon(Icons.verified, color: AppColors.gold400, size: size),
    );
  }
}
