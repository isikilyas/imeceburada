import 'package:flutter/material.dart';
import '../theme/app_theme.dart';

String currentMonth() {
  final now = DateTime.now();
  return '${now.year}-${now.month.toString().padLeft(2, '0')}';
}

String _shiftMonth(String month, int delta) {
  final parts = month.split('-');
  final y = int.parse(parts[0]);
  final m = int.parse(parts[1]);
  final date = DateTime(y, m + delta, 1);
  return '${date.year}-${date.month.toString().padLeft(2, '0')}';
}

const _monthNames = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
];

String _formatMonth(String month) {
  final parts = month.split('-');
  final m = int.parse(parts[1]);
  return '${_monthNames[m - 1]} ${parts[0]}';
}

/// Puantaj ekranlarında ay gezinmesi — şantiye ve çalışan detayında aynı widget.
class MonthSwitcher extends StatelessWidget {
  final String month;
  final ValueChanged<String> onChanged;

  const MonthSwitcher({super.key, required this.month, required this.onChanged});

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        IconButton(
          onPressed: () => onChanged(_shiftMonth(month, -1)),
          icon: const Icon(Icons.chevron_left, color: AppColors.silver400),
        ),
        Text(_formatMonth(month), style: const TextStyle(color: AppColors.silver300, fontWeight: FontWeight.w600)),
        IconButton(
          onPressed: () => onChanged(_shiftMonth(month, 1)),
          icon: const Icon(Icons.chevron_right, color: AppColors.silver400),
        ),
      ],
    );
  }
}
