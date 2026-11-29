import 'dart:math';

import 'package:flutter/material.dart';

/// Compact LeetCode-style contribution heatmap.
///
/// Ported and simplified from the LeetStreak app's ContributionCalendar:
/// renders a rolling window (default ~6 months) as month-bounded week columns,
/// exactly like leetcode.com. Takes a plain submission calendar map
/// (unix-seconds string -> submission count) so it has no model dependency.
class LeetCodeHeatmap extends StatelessWidget {
  const LeetCodeHeatmap({
    super.key,
    required this.calendar,
    this.daysBack = 182,
    this.maxCellSizePx = 9.0,
    this.cellPaddingPx = 0.1,
    this.colSpacingPx = 1.0,
    this.rowSpacingPx = 1.0,
    this.monthGapPx = 3.0,
    this.monthLabelHeight = 13.0,
    this.radius = 2.0,
    this.showLabels = true,
  });

  final Map<String, int> calendar;
  final int daysBack;
  final double maxCellSizePx;
  final double cellPaddingPx;
  final double colSpacingPx;
  final double rowSpacingPx;
  final double monthGapPx;
  final double monthLabelHeight;
  final double radius;
  final bool showLabels;

  static const Color _empty = Color(0x22FFFFFF);

  /// Classic LeetCode / GitHub green ramp (dark -> bright). Always green,
  /// independent of the app theme.
  static const List<Color> _ramp = [
    Color(0xFF0E4429),
    Color(0xFF006D32),
    Color(0xFF26A641),
    Color(0xFF39D353),
  ];

  Color _bucketColor(int count) {
    if (count <= 0) return _empty;
    if (count == 1) return _ramp[0];
    if (count <= 3) return _ramp[1];
    if (count <= 6) return _ramp[2];
    return _ramp[3];
  }

  @override
  Widget build(BuildContext context) {
    final end = DateTime.now().toUtc();
    final rangeEnd = DateTime.utc(end.year, end.month, end.day);
    final rangeStart = rangeEnd.subtract(Duration(days: max(1, daysBack) - 1));

    final segments = _buildMonthSegments(rangeStart, rangeEnd);

    final flattened = <_Col>[];
    final spans = <_Span>[];
    int running = 0;
    for (final seg in segments) {
      final startIndex = running;
      for (final sunday in seg.weeks) {
        flattened.add(_Col(sunday, seg.year, seg.month));
        running++;
      }
      spans.add(_Span(seg.month, startIndex, running - 1));
    }
    if (flattened.isEmpty) return const SizedBox.shrink();

    final gapIndices = <int>{for (int s = 1; s < spans.length; s++) spans[s].start};

    return LayoutBuilder(
      builder: (context, constraints) {
        final maxW = constraints.maxWidth;
        final totalWeeks = flattened.length;
        final totalColSpacing = colSpacingPx * max(0, totalWeeks - 1);
        final totalMonthGaps = monthGapPx * gapIndices.length;
        final widthBudget = maxW - totalColSpacing - totalMonthGaps;

        double cellSize = (widthBudget / totalWeeks) - 2 * cellPaddingPx;
        cellSize = min(cellSize, maxCellSizePx);
        cellSize = max(cellSize, 1.0);

        final columnWidth = cellSize + 2 * cellPaddingPx;
        final gridHeight = 7 * columnWidth + 6 * rowSpacingPx;

        final lefts = _columnLefts(
          flattened.length, gapIndices, columnWidth, colSpacingPx, monthGapPx);

        // Avoid showing the same month twice at both ends of the rolling window.
        final hideTrailingDup = spans.length >= 2 &&
            spans.first.month == spans.last.month;
        final labelSpans =
            hideTrailingDup ? spans.sublist(0, spans.length - 1) : spans;

        return SizedBox(
          height: gridHeight + (showLabels ? monthLabelHeight : 0),
          child: Stack(
            children: [
              Positioned(
                top: 0,
                left: 0,
                right: 0,
                height: gridHeight,
                child: _Grid(
                  columns: flattened,
                  rangeStart: rangeStart,
                  rangeEnd: rangeEnd,
                  gapIndices: gapIndices,
                  cellSize: cellSize,
                  cellPadding: cellPaddingPx,
                  colSpacing: colSpacingPx,
                  rowSpacing: rowSpacingPx,
                  monthGap: monthGapPx,
                  radius: radius,
                  colorFor: (ts) => _bucketColor(calendar['$ts'] ?? 0),
                ),
              ),
              if (showLabels)
                Positioned(
                  left: 0,
                  right: 0,
                  bottom: 0,
                  height: monthLabelHeight,
                  child: _MonthLabels(
                    spans: labelSpans,
                    lefts: lefts,
                    columnWidth: columnWidth,
                  ),
                ),
            ],
          ),
        );
      },
    );
  }

  static List<_Segment> _buildMonthSegments(DateTime start, DateTime end) {
    final segments = <_Segment>[];
    DateTime m = DateTime.utc(start.year, start.month, 1);
    final afterEnd = (end.month == 12)
        ? DateTime.utc(end.year + 1, 1, 1)
        : DateTime.utc(end.year, end.month + 1, 1);

    while (m.isBefore(afterEnd)) {
      final year = m.year;
      final month = m.month;
      final monthStart = DateTime.utc(year, month, 1);
      final monthEnd = DateTime.utc(
          month == 12 ? year + 1 : year, month == 12 ? 1 : month + 1, 0);
      final startSunday = _sundayOnOrBefore(monthStart);
      final endSaturday = _saturdayOnOrAfter(monthEnd);
      final weeks = <DateTime>[];
      for (DateTime d = startSunday;
          !d.isAfter(endSaturday);
          d = d.add(const Duration(days: 7))) {
        weeks.add(d);
      }
      segments.add(_Segment(year, month, weeks));
      m = DateTime.utc(month == 12 ? year + 1 : year, month == 12 ? 1 : month + 1, 1);
    }
    return segments;
  }

  static List<double> _columnLefts(int total, Set<int> gaps, double colWidth,
      double colSpacing, double monthGap) {
    final lefts = List<double>.filled(total, 0);
    double x = 0;
    for (int i = 0; i < total; i++) {
      if (gaps.contains(i)) x += monthGap;
      lefts[i] = x;
      x += colWidth;
      if (i != total - 1) x += colSpacing;
    }
    return lefts;
  }

  static DateTime _sundayOnOrBefore(DateTime d) {
    final base = DateTime.utc(d.year, d.month, d.day);
    return base.subtract(Duration(days: base.weekday % 7));
  }

  static DateTime _saturdayOnOrAfter(DateTime d) {
    final base = DateTime.utc(d.year, d.month, d.day);
    return base.add(Duration(days: 6 - (base.weekday % 7)));
  }
}

class _Grid extends StatelessWidget {
  const _Grid({
    required this.columns,
    required this.rangeStart,
    required this.rangeEnd,
    required this.gapIndices,
    required this.cellSize,
    required this.cellPadding,
    required this.colSpacing,
    required this.rowSpacing,
    required this.monthGap,
    required this.radius,
    required this.colorFor,
  });

  final List<_Col> columns;
  final DateTime rangeStart;
  final DateTime rangeEnd;
  final Set<int> gapIndices;
  final double cellSize;
  final double cellPadding;
  final double colSpacing;
  final double rowSpacing;
  final double monthGap;
  final double radius;
  final Color Function(int ts) colorFor;

  @override
  Widget build(BuildContext context) {
    final children = <Widget>[];
    for (int i = 0; i < columns.length; i++) {
      if (gapIndices.contains(i)) children.add(SizedBox(width: monthGap));
      final col = columns[i];
      children.add(_buildColumn(col));
      if (i != columns.length - 1) children.add(SizedBox(width: colSpacing));
    }
    return Row(crossAxisAlignment: CrossAxisAlignment.start, children: children);
  }

  Widget _buildColumn(_Col col) {
    final cells = <Widget>[];
    for (int d = 0; d < 7; d++) {
      final date = col.sunday.add(Duration(days: d));
      final inRange = !date.isBefore(rangeStart) && !date.isAfter(rangeEnd);
      final inMonth = date.year == col.year && date.month == col.month;

      Widget cell;
      if (inRange && inMonth) {
        final ts = DateTime.utc(date.year, date.month, date.day)
                .millisecondsSinceEpoch ~/
            1000;
        cell = Container(
          width: cellSize,
          height: cellSize,
          decoration: BoxDecoration(
            color: colorFor(ts),
            borderRadius: BorderRadius.circular(radius),
          ),
        );
      } else {
        cell = SizedBox(width: cellSize, height: cellSize);
      }
      cells.add(Padding(padding: EdgeInsets.all(cellPadding), child: cell));
      if (d != 6) cells.add(SizedBox(height: rowSpacing));
    }
    return Column(children: cells);
  }
}

class _MonthLabels extends StatelessWidget {
  const _MonthLabels({
    required this.spans,
    required this.lefts,
    required this.columnWidth,
  });

  final List<_Span> spans;
  final List<double> lefts;
  final double columnWidth;

  static const _months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];

  @override
  Widget build(BuildContext context) {
    final labels = <Widget>[];
    for (final s in spans) {
      final left = lefts[s.start];
      final right = lefts[s.end] + columnWidth;
      labels.add(Positioned(
        left: left,
        width: right - left,
        child: Center(
          child: Text(
            _months[s.month - 1],
            style: TextStyle(
              fontSize: 8,
              color: Colors.white.withOpacity(0.55),
              fontWeight: FontWeight.w500,
            ),
          ),
        ),
      ));
    }
    return Padding(padding: const EdgeInsets.only(top: 2), child: Stack(children: labels));
  }
}

class _Segment {
  _Segment(this.year, this.month, this.weeks);
  final int year;
  final int month;
  final List<DateTime> weeks;
}

class _Col {
  _Col(this.sunday, this.year, this.month);
  final DateTime sunday;
  final int year;
  final int month;
}

class _Span {
  _Span(this.month, this.start, this.end);
  final int month;
  final int start;
  final int end;
}
