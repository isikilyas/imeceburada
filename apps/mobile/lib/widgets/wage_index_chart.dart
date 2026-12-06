import 'package:fl_chart/fl_chart.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../core/locale_store.dart';
import '../models/index_point.dart';
import '../theme/app_theme.dart';

const _colorAverage = Color(0xFF3987E5);
const _colorMedian = Color(0xFFD95926);
const _colorExpectation = Color(0xFF199E70);
const _gridColor = Color(0xFF262B35);
const _axisColor = Color(0xFF898781);

/// Piyasa/malzeme endeksi için aylık ortalama/medyan/beklenti çizgi grafiği —
/// web'deki IndexChart ile aynı veriyi (IndexPoint listesi) görselleştirir.
class WageIndexChart extends StatelessWidget {
  const WageIndexChart({super.key, required this.points, required this.unitLabel});

  final List<IndexPoint> points;
  final String unitLabel;

  @override
  Widget build(BuildContext context) {
    final t = context.watch<LocaleStore>().t;
    if (points.length < 2) return const SizedBox.shrink();

    final hasExpectation = points.any((p) => p.expectationAverage != null);
    final allValues = [
      ...points.map((p) => p.averageAmount.toDouble()),
      ...points.map((p) => p.medianAmount.toDouble()),
      if (hasExpectation) ...points.where((p) => p.expectationAverage != null).map((p) => p.expectationAverage!.toDouble()),
    ];
    final minY = allValues.reduce((a, b) => a < b ? a : b);
    final maxY = allValues.reduce((a, b) => a > b ? a : b);
    final padding = (maxY - minY) * 0.1 + 1;

    return Container(
      height: 260,
      padding: const EdgeInsets.fromLTRB(8, 16, 16, 8),
      decoration: BoxDecoration(
        color: AppColors.ink900,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: AppColors.ink800),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Wrap(
            spacing: 14,
            children: [
              _LegendDot(color: _colorAverage, label: t('marketIndex.chart.average')),
              _LegendDot(color: _colorMedian, label: t('marketIndex.chart.median')),
              if (hasExpectation) _LegendDot(color: _colorExpectation, label: t('marketIndex.chart.expectation'), dashed: true),
            ],
          ),
          const SizedBox(height: 8),
          Expanded(
            child: LineChart(
              LineChartData(
                minY: minY - padding,
                maxY: maxY + padding,
                gridData: const FlGridData(drawVerticalLine: false, horizontalInterval: null, getDrawingHorizontalLine: _gridLine),
                borderData: FlBorderData(show: false),
                titlesData: FlTitlesData(
                  topTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
                  rightTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
                  leftTitles: AxisTitles(
                    sideTitles: SideTitles(
                      showTitles: true,
                      reservedSize: 44,
                      getTitlesWidget: (value, meta) =>
                          Text(value.toInt().toString(), style: const TextStyle(color: _axisColor, fontSize: 10)),
                    ),
                  ),
                  bottomTitles: AxisTitles(
                    sideTitles: SideTitles(
                      showTitles: true,
                      reservedSize: 24,
                      getTitlesWidget: (value, meta) {
                        final i = value.toInt();
                        if (i < 0 || i >= points.length) return const SizedBox.shrink();
                        return Padding(
                          padding: const EdgeInsets.only(top: 6),
                          child: Text(points[i].month, style: const TextStyle(color: _axisColor, fontSize: 10)),
                        );
                      },
                    ),
                  ),
                ),
                lineTouchData: LineTouchData(
                  touchTooltipData: LineTouchTooltipData(
                    getTooltipColor: (_) => AppColors.ink950,
                    getTooltipItems: (spots) => spots
                        .map((s) => LineTooltipItem(
                              '${s.y.round()} $unitLabel',
                              TextStyle(color: s.bar.color ?? AppColors.silver300, fontSize: 11, fontWeight: FontWeight.w600),
                            ))
                        .toList(),
                  ),
                ),
                lineBarsData: [
                  _line(points.asMap().entries.map((e) => FlSpot(e.key.toDouble(), e.value.averageAmount.toDouble())).toList(),
                      _colorAverage),
                  _line(points.asMap().entries.map((e) => FlSpot(e.key.toDouble(), e.value.medianAmount.toDouble())).toList(),
                      _colorMedian),
                  if (hasExpectation)
                    _line(
                      points
                          .asMap()
                          .entries
                          .where((e) => e.value.expectationAverage != null)
                          .map((e) => FlSpot(e.key.toDouble(), e.value.expectationAverage!.toDouble()))
                          .toList(),
                      _colorExpectation,
                      dashed: true,
                    ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

LineChartBarData _line(List<FlSpot> spots, Color color, {bool dashed = false}) {
  return LineChartBarData(
    spots: spots,
    isCurved: true,
    color: color,
    barWidth: 2,
    dashArray: dashed ? [6, 4] : null,
    dotData: FlDotData(show: true, getDotPainter: (spot, percent, bar, index) {
      return FlDotCirclePainter(radius: 3, color: color, strokeWidth: 0);
    }),
    belowBarData: BarAreaData(show: false),
  );
}

FlLine _gridLine(double value) => const FlLine(color: _gridColor, strokeWidth: 1);

class _LegendDot extends StatelessWidget {
  const _LegendDot({required this.color, required this.label, this.dashed = false});

  final Color color;
  final String label;
  final bool dashed;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(width: 10, height: 10, decoration: BoxDecoration(color: color, shape: BoxShape.circle)),
        const SizedBox(width: 4),
        Text(label, style: const TextStyle(color: AppColors.silver400, fontSize: 11)),
      ],
    );
  }
}
