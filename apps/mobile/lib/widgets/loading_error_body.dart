import 'package:flutter/material.dart';
import '../theme/app_theme.dart';

/// Profil ekranlarında tekrarlanan yükleniyor/hata/içerik iskeleti.
class LoadingErrorBody extends StatelessWidget {
  final bool isLoading;
  final String? loadError;
  final WidgetBuilder contentBuilder;

  const LoadingErrorBody({
    super.key,
    required this.isLoading,
    required this.loadError,
    required this.contentBuilder,
  });

  @override
  Widget build(BuildContext context) {
    if (isLoading) {
      return const Center(child: CircularProgressIndicator(color: AppColors.gold500));
    }
    if (loadError != null) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Text(loadError!, style: const TextStyle(color: AppColors.red400)),
        ),
      );
    }
    return contentBuilder(context);
  }
}
