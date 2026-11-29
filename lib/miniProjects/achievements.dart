import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:portfolio/widgets/background_orbital_star.dart';
import 'package:portfolio/const/data.dart';
import 'package:portfolio/Models/achievement_model.dart';

/// Placement drives the accent — same rank, same colour, every time. Prominence
/// is carried by fill vs outline and by tile size, so the palette never turns
/// into "one arbitrary hue per card".
const _kInk = Color(0xFF101014);
const _kSurface = Color(0xFF15151C);

/// One curve for the whole screen so the entrance, the hover lift and the
/// expand all read as the same motion rather than three unrelated effects.
/// A long exponential tail: quick to commit, slow to settle.
const Curve _kEase = Cubic(0.22, 1.0, 0.36, 1.0);
const _kHoverMs = Duration(milliseconds: 170); // feedback wants to feel instant
const _kResizeMs = Duration(milliseconds: 340); // geometry wants room to travel

Color _accentFor(int? rank) {
  switch (rank) {
    case 1:
      return const Color(0xFFD7FF3E); // lime
    case 2:
      return const Color(0xFFB9A7FF); // periwinkle
    case 3:
      return const Color(0xFFE8B08A); // clay
    default:
      return const Color(0xFFF4F1EA); // off-white — unplaced
  }
}

const _kOrdinalSuffixes = {1: 'st', 2: 'nd', 3: 'rd'};

/// One line that gives the screen a shape before anything is read.
/// Derived from the data, so there are no hand-maintained counts to drift.
String _summaryLine() {
  final n = achievements.length;
  final firsts = achievements.where((a) => a.rank == 1).length;
  final years = achievements
      .map((a) => RegExp(r'\d{4}').firstMatch(a.date)?.group(0))
      .whereType<String>()
      .toList()
    ..sort();

  return [
    '$n ${n == 1 ? "win" : "wins"}',
    if (firsts > 0) '$firsts× 1st place',
    if (years.isNotEmpty)
      years.first == years.last ? years.first : '${years.first}–${years.last}',
  ].join('   ·   ');
}

class Achievements extends StatefulWidget {
  const Achievements({super.key});

  @override
  State<Achievements> createState() => _AchievementsState();
}

class _AchievementsState extends State<Achievements>
    with SingleTickerProviderStateMixin {
  static const _stagger = 70; // ms between tiles
  static const _travel = 520; // ms for one tile to settle

  late final AnimationController _enter;
  int? _expanded;

  // ponytail: one controller drives every tile through Intervals, instead of
  // an AnimationController + delayed forward() per card.
  int get _totalMs =>
      _travel + _stagger * (achievements.length - 1).clamp(0, 40);

  @override
  void initState() {
    super.initState();
    _enter = AnimationController(
      vsync: this,
      duration: Duration(milliseconds: _totalMs),
    )..forward();
  }

  @override
  void dispose() {
    _enter.dispose();
    super.dispose();
  }

  Animation<double> _entranceFor(int index) {
    final startMs = _stagger * index;
    // Each tile travels for exactly _travel. Ending every interval at 1.0
    // instead quietly compressed each later tile into a shorter, snappier
    // move than the one before it, which is what made the cascade feel ragged.
    return CurvedAnimation(
      parent: _enter,
      curve: Interval(
        (startMs / _totalMs).clamp(0.0, 1.0),
        ((startMs + _travel) / _totalMs).clamp(0.0, 1.0),
        curve: _kEase,
      ),
    );
  }

  /// Index 0 is the hero on its own row; everything after pairs up.
  List<List<int>> get _rows {
    if (achievements.isEmpty) return const [];
    return [
      [0],
      for (var i = 1; i < achievements.length; i += 2)
        [i, if (i + 1 < achievements.length) i + 1],
    ];
  }

  Widget _row(List<int> indices, {required bool heroRow}) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        for (var k = 0; k < indices.length; k++) ...[
          if (k > 0) const SizedBox(width: 12),
          Expanded(
            child: _BentoTile(
              achievement: achievements[indices[k]],
              hero: heroRow,
              expanded: _expanded == indices[k],
              entrance: _entranceFor(indices[k]),
              onTap: () => setState(
                () => _expanded =
                    _expanded == indices[k] ? null : indices[k],
              ),
            ),
          ),
        ],
        // A trailing odd tile stays half width rather than stretching out
        // into a second hero.
        if (!heroRow && indices.length == 1) ...[
          const SizedBox(width: 12),
          const Expanded(child: SizedBox.shrink()),
        ],
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.transparent,
      body: Stack(
        children: [
          const RepaintBoundary(child: CosmicBackground()),
          if (achievements.isEmpty)
            const _EmptyState()
          else
            SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(16, 18, 16, 32),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    _summaryLine(),
                    style: GoogleFonts.jetBrainsMono(
                      fontSize: 11,
                      fontWeight: FontWeight.w500,
                      letterSpacing: 0.2,
                      color: Colors.white.withOpacity(0.55),
                    ),
                  ),
                  const SizedBox(height: 18),
                  // Explicit rows, not a Wrap. A Wrap re-flows children into
                  // different runs the moment one changes size, so siblings
                  // teleport while the tapped tile animates. Here every
                  // position is a function of the animated heights above it,
                  // so the whole column glides together.
                  for (var r = 0; r < _rows.length; r++) ...[
                    if (r > 0) const SizedBox(height: 12),
                    _row(_rows[r], heroRow: r == 0),
                  ],
                ],
              ),
            ),
        ],
      ),
    );
  }
}

class _BentoTile extends StatefulWidget {
  const _BentoTile({
    required this.achievement,
    required this.hero,
    required this.expanded,
    required this.entrance,
    required this.onTap,
  });

  final AchievementModel achievement;
  final bool hero;
  final bool expanded;
  final Animation<double> entrance;
  final VoidCallback onTap;

  @override
  State<_BentoTile> createState() => _BentoTileState();
}

class _BentoTileState extends State<_BentoTile> {
  bool _hovered = false;

  @override
  Widget build(BuildContext context) {
    final a = widget.achievement;
    final accent = _accentFor(a.rank);
    final filled = widget.hero;

    final fg = filled ? _kInk : Colors.white;
    // Secondary text is tinted by the surface it sits on, never grey.
    final dim = filled ? _kInk.withOpacity(0.60) : accent.withOpacity(0.72);

    return AnimatedBuilder(
      animation: widget.entrance,
      builder: (context, child) {
        final t = widget.entrance.value;
        return Opacity(
          opacity: t,
          child: Transform.translate(
            offset: Offset(0, 16 * (1 - t)),
            child: child,
          ),
        );
      },
      child: MouseRegion(
        cursor: SystemMouseCursors.click,
        onEnter: (_) => setState(() => _hovered = true),
        onExit: (_) => setState(() => _hovered = false),
        child: AnimatedContainer(
          duration: _kHoverMs,
          curve: _kEase,
          transform: Matrix4.translationValues(0, _hovered ? -3 : 0, 0),
          decoration: BoxDecoration(
            color: filled ? accent : _kSurface,
            borderRadius: BorderRadius.circular(18),
            // Elevation declared once: filled tiles cast, outlined tiles rim.
            border: filled
                ? null
                : Border.all(
                    color: accent.withOpacity(_hovered ? 0.85 : 0.42),
                    width: 1,
                  ),
            boxShadow: filled
                ? [
                    BoxShadow(
                      color: accent.withOpacity(0.20),
                      blurRadius: _hovered ? 30 : 20,
                      offset: const Offset(0, 12),
                    ),
                  ]
                : null,
          ),
          child: Material(
            color: Colors.transparent,
            child: InkWell(
              onTap: widget.onTap,
              borderRadius: BorderRadius.circular(18),
              splashColor: (filled ? _kInk : accent).withOpacity(0.10),
              highlightColor: (filled ? _kInk : accent).withOpacity(0.06),
              focusColor: accent.withOpacity(0.14),
              // Sits inside the decoration, so the tile's own height is what
              // animates — the Row above it and every row below then follow
              // frame by frame instead of snapping to the final layout.
              child: AnimatedSize(
                duration: _kResizeMs,
                curve: _kEase,
                alignment: Alignment.topCenter,
                child: ConstrainedBox(
                  constraints:
                      BoxConstraints(minHeight: widget.hero ? 158 : 134),
                  child: Padding(
                    padding: EdgeInsets.all(widget.hero ? 18 : 14),
                    child: _content(a, accent, fg, dim, filled),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _content(
    AchievementModel a,
    Color accent,
    Color fg,
    Color dim,
    bool filled,
  ) {
    final big = widget.hero ? 46.0 : 30.0;
    final rank = a.rank;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // The placement is the headline — it leads, the prose follows.
            Text.rich(
              TextSpan(
                children: [
                  TextSpan(
                    text: rank == null ? '—' : '$rank',
                    style: GoogleFonts.spaceGrotesk(
                      fontSize: big,
                      fontWeight: FontWeight.w800,
                      height: 1.0,
                      letterSpacing: big * -0.03,
                      color: fg,
                    ),
                  ),
                  if (rank != null)
                    TextSpan(
                      text: _kOrdinalSuffixes[rank] ?? 'th',
                      style: GoogleFonts.spaceGrotesk(
                        fontSize: big * 0.4,
                        fontWeight: FontWeight.w700,
                        height: 1.0,
                        color: dim,
                      ),
                    ),
                ],
              ),
            ),
            const Spacer(),
            Padding(
              padding: const EdgeInsets.only(top: 4),
              child: Text(
                a.date,
                style: GoogleFonts.jetBrainsMono(
                  fontSize: widget.hero ? 11 : 10,
                  fontWeight: FontWeight.w500,
                  color: dim,
                ),
              ),
            ),
          ],
        ),
        SizedBox(height: widget.hero ? 14 : 10),
        Text(
          a.title,
          maxLines: widget.expanded ? 3 : 2,
          overflow: TextOverflow.ellipsis,
          style: GoogleFonts.spaceGrotesk(
            fontSize: widget.hero ? 19 : 14,
            fontWeight: FontWeight.w700,
            height: 1.2,
            letterSpacing: -0.3,
            color: fg,
          ),
        ),
        // What was actually built. Two events share one project here, and
        // seeing the same name twice is the story, not a duplication bug.
        if (a.project != null) ...[
          const SizedBox(height: 6),
          Text(
            a.project!,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: GoogleFonts.openSans(
              fontSize: widget.hero ? 12.5 : 11.5,
              fontWeight: FontWeight.w600,
              height: 1.3,
              color: filled
                  ? _kInk.withOpacity(0.72)
                  : Colors.white.withOpacity(0.82),
            ),
          ),
        ],
        if (widget.expanded) ...[
          if (a.org != null) ...[
            const SizedBox(height: 8),
            Text(
              a.org!,
              style: GoogleFonts.openSans(
                fontSize: 11.5,
                height: 1.35,
                color: dim,
              ),
            ),
          ],
          const SizedBox(height: 12),
          Text(
            a.description,
            style: GoogleFonts.openSans(
              fontSize: 12.5,
              height: 1.6,
              color: filled ? _kInk.withOpacity(0.78) : Colors.white70,
            ),
          ),
        ],
        if (a.prize != null && (widget.hero || widget.expanded)) ...[
          const SizedBox(height: 14),
          _PrizePill(label: a.prize!, accent: accent, filled: filled),
        ],
      ],
    );
  }
}

class _PrizePill extends StatelessWidget {
  const _PrizePill({
    required this.label,
    required this.accent,
    required this.filled,
  });

  final String label;
  final Color accent;
  final bool filled;

  @override
  Widget build(BuildContext context) {
    final on = filled ? _kInk : accent;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: on.withOpacity(filled ? 0.12 : 0.14),
        borderRadius: BorderRadius.circular(20),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(Icons.emoji_events_rounded, size: 13, color: on),
          const SizedBox(width: 6),
          Flexible(
            child: Text(
              label,
              overflow: TextOverflow.ellipsis,
              style: GoogleFonts.jetBrainsMono(
                fontSize: 11.5,
                fontWeight: FontWeight.w600,
                color: on,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _EmptyState extends StatelessWidget {
  const _EmptyState();

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Text(
        'Nothing here yet.',
        style: GoogleFonts.spaceGrotesk(
          fontSize: 14,
          fontWeight: FontWeight.w500,
          color: Colors.white.withOpacity(0.5),
        ),
      ),
    );
  }
}
