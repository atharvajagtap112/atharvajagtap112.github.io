import 'dart:math';

import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:portfolio/widgets/ascii_glitch_ripple.dart';

// Near-black rather than the old navy: lime reads far hotter against it, and
// it lines up with the ink the achievement tiles already sit on.
const _kGround = Color(0xFF0B0B10);
const _kAccent = Color(0xFFD7FF3E); // same lime the rest of the portfolio uses

/// Shared with the other screens: quick to commit, long tail.
const Curve _kEase = Cubic(0.22, 1.0, 0.36, 1.0);
const _kResizeMs = Duration(milliseconds: 340);

/// A phrase in the bio that opens up when tapped.
class _Note {
  const _Note(this.title, this.lines);
  final String title;
  final List<String> lines;
}

/// One segment of the bio. A [note] makes the segment tappable.
class _Seg {
  const _Seg(this.text, [this.note]);
  final String text;
  final _Note? note;
}

/// The bio, written as segments rather than parsed out of a blob — the live
/// phrases are structural, so they should be data, not a regex over prose.
const List<_Seg> _bio = [
  _Seg("I'm a final-year Computer Engineering student at "),
  _Seg(
    'DYPCOE',
    _Note('D.Y. Patil College of Engineering, Pune', [
      'Computer Engineering, final year',
      '8.9 CGPA',
    ]),
  ),
  _Seg(
    ', in Pune.\n\nI got into this because I liked making things that '
    "actually run, and I'd rather understand the whole thing than one "
    'slice of it. So I work at both ends: ',
  ),
  _Seg(
    'Java and Spring',
    _Note('Behind the scenes', [
      'Spring Boot · Spring Security · JWT',
      'Microservices · Kafka · MySQL · Docker',
      'JUnit and Mockito for the tests',
    ]),
  ),
  _Seg(' behind the scenes, '),
  _Seg(
    'React or Flutter',
    _Note('In front', [
      'Flutter with Riverpod, GetX and Firebase',
      'React with Redux and Tailwind',
      'This phone you are holding is Flutter too',
    ]),
  ),
  _Seg(
    " in front.\n\nAway from the screen I'm usually drawing, behind a "
    'camera, or gaming.',
  ),
];

class About extends StatefulWidget {
  const About({super.key});

  @override
  State<About> createState() => _AboutState();
}

class _AboutState extends State<About> with SingleTickerProviderStateMixin {
  late final AnimationController _enter;

  /// Recognisers live as long as the state does. Building them inside build()
  /// would leak one per tappable phrase on every rebuild.
  final Map<int, TapGestureRecognizer> _taps = {};
  int? _active;

  @override
  void initState() {
    super.initState();
    _enter = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 900),
    )..forward();

    for (var i = 0; i < _bio.length; i++) {
      if (_bio[i].note == null) continue;
      _taps[i] = TapGestureRecognizer()
        ..onTap = () => setState(() => _active = _active == i ? null : i);
    }
  }

  @override
  void dispose() {
    for (final t in _taps.values) {
      t.dispose();
    }
    _enter.dispose();
    super.dispose();
  }

  Animation<double> _step(double start) => CurvedAnimation(
        parent: _enter,
        curve: Interval(start, (start + 0.55).clamp(0.0, 1.0), curve: _kEase),
      );

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: _kGround,
      body: Stack(
        children: [
          const Positioned.fill(child: _RippleField()),
          SingleChildScrollView(
            padding: const EdgeInsets.fromLTRB(20, 26, 20, 36),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _Rise(
                  animation: _step(0.0),
                  child: _name(),
                ),
                const SizedBox(height: 10),
                _Rise(
                  animation: _step(0.10),
                  child: Text(
                    'full-stack  ·  flutter  ·  pune',
                    style: GoogleFonts.jetBrainsMono(
                      fontSize: 11,
                      fontWeight: FontWeight.w500,
                      color: Colors.white.withOpacity(0.50),
                    ),
                  ),
                ),
                const SizedBox(height: 22),
                Divider(color: Colors.white.withOpacity(0.10), height: 1),
                const SizedBox(height: 22),
                _Rise(
                  animation: _step(0.20),
                  child: _paragraph(),
                ),
                // The detail opens directly under the prose, so the phrase you
                // tapped and the answer stay in one eyeline.
                AnimatedSize(
                  duration: _kResizeMs,
                  curve: _kEase,
                  alignment: Alignment.topCenter,
                  child: AnimatedSwitcher(
                    duration: const Duration(milliseconds: 200),
                    child: _active == null
                        ? const SizedBox(
                            key: ValueKey('none'),
                            width: double.infinity,
                          )
                        : Padding(
                            key: ValueKey(_active),
                            padding: const EdgeInsets.only(top: 18),
                            child: _noteCard(_bio[_active!].note!),
                          ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _name() {
    final style = GoogleFonts.spaceGrotesk(
      fontSize: 42,
      fontWeight: FontWeight.w800,
      height: 1.0,
      letterSpacing: -1.4,
      color: Colors.white,
    ).copyWith(
      // Space Grotesk has no block or box-drawing glyphs for the ripple.
      fontFamilyFallback: [GoogleFonts.jetBrainsMono().fontFamily!],
    );

    return DefaultTextStyle(
      style: style,
      child: const Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          AsciiGlitchRipple(text: 'Atharva'),
          AsciiGlitchRipple(text: 'Jagtap'),
        ],
      ),
    );
  }

  Widget _paragraph() {
    return Text.rich(
      TextSpan(
        children: [
          for (var i = 0; i < _bio.length; i++)
            if (_bio[i].note == null)
              TextSpan(text: _bio[i].text)
            else
              TextSpan(
                text: _bio[i].text,
                recognizer: _taps[i],
                mouseCursor: SystemMouseCursors.click,
                style: TextStyle(
                  color: _active == i ? _kAccent : Colors.white,
                  fontWeight: FontWeight.w600,
                  decoration: TextDecoration.underline,
                  decorationColor: (_active == i ? _kAccent : Colors.white)
                      .withOpacity(0.45),
                  decorationThickness: 1,
                ),
              ),
        ],
      ),
      style: GoogleFonts.openSans(
        fontSize: 14,
        height: 1.75,
        color: Colors.white.withOpacity(0.72),
      ),
    );
  }

  Widget _noteCard(_Note note) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 16),
      decoration: BoxDecoration(
        color: Colors.white.withOpacity(0.04),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: _kAccent.withOpacity(0.35), width: 1),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            note.title,
            style: GoogleFonts.spaceGrotesk(
              fontSize: 14,
              fontWeight: FontWeight.w700,
              letterSpacing: -0.2,
              color: _kAccent,
            ),
          ),
          const SizedBox(height: 10),
          for (final line in note.lines)
            Padding(
              padding: const EdgeInsets.only(bottom: 5),
              child: Text(
                line,
                style: GoogleFonts.jetBrainsMono(
                  fontSize: 11,
                  height: 1.5,
                  color: Colors.white.withOpacity(0.78),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

/// Slow concentric waves running through a field of short strokes — the same
/// ripple motif the name uses, at a fraction of the speed. Pure geometry, no
/// texture assets, and it never asks to be looked at.
class _RippleField extends StatefulWidget {
  const _RippleField();

  @override
  State<_RippleField> createState() => _RippleFieldState();
}

class _RippleFieldState extends State<_RippleField>
    with SingleTickerProviderStateMixin {
  late final AnimationController _t;

  @override
  void initState() {
    super.initState();
    _t = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 14),
    )..repeat();
  }

  @override
  void dispose() {
    _t.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return RepaintBoundary(
      child: AnimatedBuilder(
        animation: _t,
        builder: (context, _) => CustomPaint(painter: _RipplePainter(_t.value)),
      ),
    );
  }
}

class _RipplePainter extends CustomPainter {
  _RipplePainter(this.t);

  final double t;

  static const _spacing = 26.0;
  static const _len = 9.0;

  @override
  void paint(Canvas canvas, Size size) {
    // Waves radiate from behind the name, so the busiest rings sit under the
    // quietest part of the layout rather than under the body copy.
    final origin = Offset(size.width * 0.18, size.height * 0.14);

    // ponytail: three buckets batched into three paths, instead of a paint
    // mutation and a drawLine per stroke.
    final dim = Path();
    final mid = Path();
    final crest = Path();

    for (var y = _spacing / 2; y < size.height; y += _spacing) {
      for (var x = _spacing / 2; x < size.width; x += _spacing) {
        final dx = x - origin.dx;
        final dy = y - origin.dy;
        final phase = sqrt(dx * dx + dy * dy) / 78 - t * 2 * pi;
        final s = sin(phase);

        // Each stroke lies along the wavefront and tilts as the wave passes.
        final angle = atan2(dy, dx) + pi / 2 + s * 0.85;
        final hx = cos(angle) * (_len / 2);
        final hy = sin(angle) * (_len / 2);

        final path = s > 0.82 ? crest : (s > 0.2 ? mid : dim);
        path.moveTo(x - hx, y - hy);
        path.lineTo(x + hx, y + hy);
      }
    }

    final paint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.1
      ..strokeCap = StrokeCap.round;

    canvas.drawPath(dim, paint..color = Colors.white.withOpacity(0.05));
    canvas.drawPath(mid, paint..color = Colors.white.withOpacity(0.11));
    canvas.drawPath(crest, paint..color = _kAccent.withOpacity(0.30));
  }

  @override
  bool shouldRepaint(_RipplePainter old) => old.t != t;
}

/// Fade and rise on one shared controller.
class _Rise extends StatelessWidget {
  const _Rise({required this.animation, required this.child});

  final Animation<double> animation;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: animation,
      builder: (context, inner) {
        final t = animation.value;
        return Opacity(
          opacity: t,
          child: Transform.translate(
            offset: Offset(0, 14 * (1 - t)),
            child: inner,
          ),
        );
      },
      child: child,
    );
  }
}
