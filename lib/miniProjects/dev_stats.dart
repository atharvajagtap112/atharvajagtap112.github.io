import 'dart:math';

import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:portfolio/Providers/current_state.dart';
import 'package:portfolio/Services/dev_stats_api.dart';
import 'package:provider/provider.dart';

const _bg = Color(0xFF0D1117);
const _card = Color(0xFF161B22);
const _border = Color(0xFF30363D);
const _fg = Color(0xFFE6EDF3);
const _dim = Color(0xFF8B949E);
const _green = Color(0xFF39D353);
const _leetEasy = Color(0xFF00B8A3);
const _leetMedium = Color(0xFFFFC01E);
const _leetHard = Color(0xFFFF375F);

const _heatmapLevels = [
  Color(0xFF161B22),
  Color(0xFF0E4429),
  Color(0xFF006D32),
  Color(0xFF26A641),
  Color(0xFF39D353),
];

class DevStatsApp extends StatefulWidget {
  const DevStatsApp({super.key});

  @override
  State<DevStatsApp> createState() => _DevStatsAppState();
}

class _DevStatsAppState extends State<DevStatsApp> {
  Future<GitHubStats?>? _github;
  Future<LeetCodeStats?>? _leetcode;

  @override
  void initState() {
    super.initState();
    _load();
  }

  void _load() {
    setState(() {
      _github = DevStatsApiService.fetchGithubStats();
      _leetcode = DevStatsApiService.fetchLeetCodeStats();
    });
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      color: _bg,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(14, 14, 14, 24),
        children: [
          Text(
            'Live from GitHub & LeetCode — no screenshots, real data.',
            style: GoogleFonts.jetBrainsMono(fontSize: 11, color: _dim),
          ),
          const SizedBox(height: 14),
          FutureBuilder<GitHubStats?>(
            future: _github,
            builder: (context, snap) {
              if (snap.connectionState != ConnectionState.done) {
                return const _LoadingCard(label: 'Fetching GitHub…');
              }
              if (snap.data == null) {
                return _ErrorCard(
                  label: 'GitHub stats unavailable right now',
                  profileUrl: 'https://github.com/$kGithubUsername',
                  onRetry: _load,
                );
              }
              return _GitHubCard(stats: snap.data!);
            },
          ),
          const SizedBox(height: 14),
          FutureBuilder<LeetCodeStats?>(
            future: _leetcode,
            builder: (context, snap) {
              if (snap.connectionState != ConnectionState.done) {
                return const _LoadingCard(label: 'Fetching LeetCode…');
              }
              if (snap.data == null) {
                return _ErrorCard(
                  label: 'LeetCode stats unavailable right now',
                  profileUrl: 'https://leetcode.com/u/$kLeetcodeUsername/',
                  onRetry: _load,
                );
              }
              return _LeetCodeCard(stats: snap.data!);
            },
          ),
        ],
      ),
    );
  }
}

class _StatCard extends StatelessWidget {
  const _StatCard({required this.child});
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: _card,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: _border),
      ),
      child: child,
    ).animate().fadeIn(duration: 350.ms).moveY(begin: 12, end: 0);
  }
}

class _LoadingCard extends StatelessWidget {
  const _LoadingCard({required this.label});
  final String label;

  @override
  Widget build(BuildContext context) {
    return _StatCard(
      child: Row(
        children: [
          const SizedBox(
            height: 18,
            width: 18,
            child: CircularProgressIndicator(strokeWidth: 2, color: _green),
          ),
          const SizedBox(width: 12),
          Text(label,
              style: GoogleFonts.jetBrainsMono(fontSize: 12, color: _dim)),
        ],
      ),
    );
  }
}

class _ErrorCard extends StatelessWidget {
  const _ErrorCard({
    required this.label,
    required this.profileUrl,
    required this.onRetry,
  });
  final String label;
  final String profileUrl;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    final currentState = Provider.of<CurrentState>(context, listen: false);
    return _StatCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label,
              style: GoogleFonts.jetBrainsMono(fontSize: 12, color: _fg)),
          const SizedBox(height: 10),
          Row(
            children: [
              TextButton.icon(
                onPressed: onRetry,
                icon: const Icon(Icons.refresh, size: 16, color: _green),
                label: Text('Retry',
                    style: GoogleFonts.jetBrainsMono(
                        fontSize: 12, color: _green)),
              ),
              TextButton.icon(
                onPressed: () => currentState.launchInBrowser(profileUrl),
                icon: const Icon(Icons.open_in_new, size: 16, color: _dim),
                label: Text('Open profile',
                    style:
                        GoogleFonts.jetBrainsMono(fontSize: 12, color: _dim)),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _CardHeader extends StatelessWidget {
  const _CardHeader({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.url,
  });
  final Widget icon;
  final String title;
  final String subtitle;
  final String url;

  @override
  Widget build(BuildContext context) {
    final currentState = Provider.of<CurrentState>(context, listen: false);
    return Row(
      children: [
        icon,
        const SizedBox(width: 10),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(title,
                  style: GoogleFonts.exo(
                      fontSize: 15,
                      fontWeight: FontWeight.w700,
                      color: _fg)),
              Text(subtitle,
                  style:
                      GoogleFonts.jetBrainsMono(fontSize: 10, color: _dim)),
            ],
          ),
        ),
        IconButton(
          onPressed: () => currentState.launchInBrowser(url),
          icon: const Icon(Icons.open_in_new, size: 16, color: _dim),
        ),
      ],
    );
  }
}

class _MiniStat extends StatelessWidget {
  const _MiniStat({required this.value, required this.label});
  final String value;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 8),
        margin: const EdgeInsets.symmetric(horizontal: 3),
        decoration: BoxDecoration(
          color: _bg,
          borderRadius: BorderRadius.circular(10),
          border: Border.all(color: _border),
        ),
        child: Column(
          children: [
            Text(value,
                style: GoogleFonts.exo(
                    fontSize: 16, fontWeight: FontWeight.w800, color: _fg)),
            Text(label,
                style: GoogleFonts.jetBrainsMono(fontSize: 9, color: _dim)),
          ],
        ),
      ),
    );
  }
}

// ---------------------------------------------------------------- GitHub

class _GitHubCard extends StatelessWidget {
  const _GitHubCard({required this.stats});
  final GitHubStats stats;

  @override
  Widget build(BuildContext context) {
    return _StatCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _CardHeader(
            icon: const Icon(Icons.code, color: _fg, size: 26),
            title: 'GitHub',
            subtitle: '@$kGithubUsername',
            url: 'https://github.com/$kGithubUsername',
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              _MiniStat(
                  value: '${stats.totalContributions}',
                  label: 'contributions'),
              _MiniStat(value: '${stats.publicRepos}', label: 'repos'),
              _MiniStat(value: '${stats.followers}', label: 'followers'),
            ],
          ),
          const SizedBox(height: 14),
          _ContributionHeatmap(days: stats.days),
          const SizedBox(height: 8),
          Row(
            mainAxisAlignment: MainAxisAlignment.end,
            children: [
              Text('Less ',
                  style: GoogleFonts.jetBrainsMono(fontSize: 9, color: _dim)),
              for (final c in _heatmapLevels)
                Container(
                  height: 8,
                  width: 8,
                  margin: const EdgeInsets.symmetric(horizontal: 1.5),
                  decoration: BoxDecoration(
                    color: c,
                    borderRadius: BorderRadius.circular(2),
                    border: Border.all(color: _border, width: 0.5),
                  ),
                ),
              Text(' More',
                  style: GoogleFonts.jetBrainsMono(fontSize: 9, color: _dim)),
            ],
          ),
        ],
      ),
    );
  }
}

class _ContributionHeatmap extends StatelessWidget {
  const _ContributionHeatmap({required this.days});
  final List<ContributionDay> days;

  @override
  Widget build(BuildContext context) {
    if (days.isEmpty) {
      return Text('No contribution data',
          style: GoogleFonts.jetBrainsMono(fontSize: 11, color: _dim));
    }

    // Build week columns (GitHub style: rows are weekdays, Sunday first).
    final weeks = <List<ContributionDay?>>[];
    var column = List<ContributionDay?>.filled(7, null, growable: false);
    for (final day in days) {
      final row = day.date.weekday % 7; // Sunday -> 0
      column[row] = day;
      if (row == 6) {
        weeks.add(column);
        column = List<ContributionDay?>.filled(7, null, growable: false);
      }
    }
    if (column.any((d) => d != null)) weeks.add(column);

    const cell = 9.0;
    const gap = 2.5;

    return SizedBox(
      height: 7 * (cell + gap),
      child: ListView.builder(
        scrollDirection: Axis.horizontal,
        reverse: true, // latest weeks visible first
        itemCount: weeks.length,
        itemBuilder: (context, i) {
          final week = weeks[weeks.length - 1 - i];
          return Column(
            children: [
              for (final day in week)
                Tooltip(
                  message: day == null
                      ? ''
                      : '${day.count} contribution${day.count == 1 ? '' : 's'} · '
                          '${day.date.day}/${day.date.month}/${day.date.year}',
                  child: Container(
                    height: cell,
                    width: cell,
                    margin: const EdgeInsets.all(gap / 2),
                    decoration: BoxDecoration(
                      color: day == null
                          ? Colors.transparent
                          : _heatmapLevels[day.level.clamp(0, 4)],
                      borderRadius: BorderRadius.circular(2),
                    ),
                  ),
                ),
            ],
          );
        },
      ),
    );
  }
}

// ---------------------------------------------------------------- LeetCode

class _LeetCodeCard extends StatelessWidget {
  const _LeetCodeCard({required this.stats});
  final LeetCodeStats stats;

  @override
  Widget build(BuildContext context) {
    final totalQuestions =
        stats.totalEasy + stats.totalMedium + stats.totalHard;
    return _StatCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _CardHeader(
            icon: const Icon(Icons.terminal, color: _leetMedium, size: 26),
            title: 'LeetCode',
            subtitle: '@$kLeetcodeUsername',
            url: 'https://leetcode.com/u/$kLeetcodeUsername/',
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              _SolvedRing(
                solved: stats.totalSolved,
                total: totalQuestions,
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  children: [
                    _DifficultyBar(
                        label: 'Easy',
                        solved: stats.easySolved,
                        total: stats.totalEasy,
                        color: _leetEasy),
                    const SizedBox(height: 8),
                    _DifficultyBar(
                        label: 'Med',
                        solved: stats.mediumSolved,
                        total: stats.totalMedium,
                        color: _leetMedium),
                    const SizedBox(height: 8),
                    _DifficultyBar(
                        label: 'Hard',
                        solved: stats.hardSolved,
                        total: stats.totalHard,
                        color: _leetHard),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          Row(
            children: [
              _MiniStat(
                  value: '🔥 ${stats.currentStreak}', label: 'day streak'),
              _MiniStat(value: '${stats.activeDays}', label: 'active days'),
              if (stats.ranking > 0)
                _MiniStat(
                    value: '#${_compact(stats.ranking)}', label: 'ranking'),
            ],
          ),
        ],
      ),
    );
  }

  String _compact(int n) {
    if (n >= 1000000) return '${(n / 1000000).toStringAsFixed(1)}M';
    if (n >= 1000) return '${(n / 1000).toStringAsFixed(1)}k';
    return '$n';
  }
}

class _SolvedRing extends StatelessWidget {
  const _SolvedRing({required this.solved, required this.total});
  final int solved;
  final int total;

  @override
  Widget build(BuildContext context) {
    final fraction = total > 0 ? solved / total : 0.0;
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0, end: fraction),
      duration: const Duration(milliseconds: 900),
      curve: Curves.easeOutCubic,
      builder: (context, value, _) {
        return SizedBox(
          height: 96,
          width: 96,
          child: CustomPaint(
            painter: _RingPainter(fraction: value),
            child: Center(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Text('$solved',
                      style: GoogleFonts.exo(
                          fontSize: 22,
                          fontWeight: FontWeight.w800,
                          color: _fg)),
                  Text('solved',
                      style: GoogleFonts.jetBrainsMono(
                          fontSize: 9, color: _dim)),
                ],
              ),
            ),
          ),
        );
      },
    );
  }
}

class _RingPainter extends CustomPainter {
  _RingPainter({required this.fraction});
  final double fraction;

  @override
  void paint(Canvas canvas, Size size) {
    final center = size.center(Offset.zero);
    final radius = size.width / 2 - 5;

    final track = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 6
      ..color = _border;
    canvas.drawCircle(center, radius, track);

    final arc = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 6
      ..strokeCap = StrokeCap.round
      ..shader = const SweepGradient(
        startAngle: -pi / 2,
        endAngle: 3 * pi / 2,
        colors: [_leetEasy, _leetMedium, _leetHard],
      ).createShader(Rect.fromCircle(center: center, radius: radius));
    canvas.drawArc(
      Rect.fromCircle(center: center, radius: radius),
      -pi / 2,
      2 * pi * fraction,
      false,
      arc,
    );
  }

  @override
  bool shouldRepaint(_RingPainter oldDelegate) =>
      oldDelegate.fraction != fraction;
}

class _DifficultyBar extends StatelessWidget {
  const _DifficultyBar({
    required this.label,
    required this.solved,
    required this.total,
    required this.color,
  });
  final String label;
  final int solved;
  final int total;
  final Color color;

  @override
  Widget build(BuildContext context) {
    final fraction = total > 0 ? solved / total : 0.0;
    return Row(
      children: [
        SizedBox(
          width: 34,
          child: Text(label,
              style: GoogleFonts.jetBrainsMono(fontSize: 10, color: color)),
        ),
        Expanded(
          child: ClipRRect(
            borderRadius: BorderRadius.circular(3),
            child: TweenAnimationBuilder<double>(
              tween: Tween(begin: 0, end: fraction),
              duration: const Duration(milliseconds: 900),
              curve: Curves.easeOutCubic,
              builder: (context, value, _) => LinearProgressIndicator(
                value: value,
                minHeight: 6,
                backgroundColor: _bg,
                valueColor: AlwaysStoppedAnimation<Color>(color),
              ),
            ),
          ),
        ),
        const SizedBox(width: 8),
        Text('$solved/$total',
            style: GoogleFonts.jetBrainsMono(fontSize: 9, color: _dim)),
      ],
    );
  }
}
