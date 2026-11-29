import 'dart:async';

import 'package:auto_size_text/auto_size_text.dart';
import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:portfolio/Providers/current_state.dart';
import 'package:portfolio/Services/dev_stats_api.dart';
import 'package:portfolio/const/data.dart';
import 'package:portfolio/widgets/bird.dart';
import 'package:portfolio/widgets/glass_card.dart';
import 'package:portfolio/widgets/leetcode_heatmap.dart';
import 'package:provider/provider.dart';

// ------------------------------------------------------------------ intro

class IntroCard extends StatelessWidget {
  const IntroCard({super.key, required this.height, required this.width});
  final double height;
  final double width;

  @override
  Widget build(BuildContext context) {
    final currentState = Provider.of<CurrentState>(context);
    final accent = currentState.defaultColorModel.color;

    return GlassCard(
      height: height,
      width: width,
      accent: accent,
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              '// hello_world',
              style: GoogleFonts.jetBrainsMono(
                fontSize: 11,
                fontWeight: FontWeight.w600,
                color: Colors.white.withOpacity(0.85),
              ),
            ),
            const SizedBox(height: 8),
            _ShimmerText(
              'Atharva\nJagtap',
              accent: accent,
              style: GoogleFonts.spaceGrotesk(
                fontSize: 34,
                height: 1.05,
                fontWeight: FontWeight.w700,
                color: Colors.white,
              ),
            ),
            SizedBox(height: height * 0.04),
            _RoleTypewriter(accent: accent),
            const Spacer(),
            const _LeetHeatmapBlock(),
            SizedBox(height: height * 0.035),
            Center(
              child: _HoverScale(
                onTap: () => currentState.launchInBrowser(linkedIn),
                child: Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
                  decoration: BoxDecoration(
                    color: Colors.black.withOpacity(0.25),
                    borderRadius: BorderRadius.circular(30),
                    border: Border.all(color: Colors.white.withOpacity(0.25)),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const _PulseDot(),
                      const SizedBox(width: 7),
                      Text(
                        'open to work',
                        style: GoogleFonts.jetBrainsMono(
                          fontSize: 10.5,
                          fontWeight: FontWeight.w600,
                          color: Colors.white,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Live 6-month LeetCode contribution heatmap for the intro card.
class _LeetHeatmapBlock extends StatefulWidget {
  const _LeetHeatmapBlock();

  @override
  State<_LeetHeatmapBlock> createState() => _LeetHeatmapBlockState();
}

class _LeetHeatmapBlockState extends State<_LeetHeatmapBlock> {
  Future<Map<String, int>?>? _calendar;

  @override
  void initState() {
    super.initState();
    _calendar = DevStatsApiService.fetchLeetCodeCalendar();
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Text(
              '// leetcode · last 6 months',
              style: GoogleFonts.jetBrainsMono(
                fontSize: 9.5,
                fontWeight: FontWeight.w600,
                color: Colors.white.withOpacity(0.75),
              ),
            ),
          ],
        ),
        const SizedBox(height: 6),
        FutureBuilder<Map<String, int>?>(
          future: _calendar,
          builder: (context, snap) {
            if (snap.connectionState != ConnectionState.done) {
              return const SizedBox(
                height: 70,
                child: Center(
                  child: SizedBox(
                    height: 16,
                    width: 16,
                    child: CircularProgressIndicator(
                      strokeWidth: 2,
                      color: Colors.white54,
                    ),
                  ),
                ),
              );
            }
            final data = snap.data;
            if (data == null || data.isEmpty) {
              return SizedBox(
                height: 70,
                child: Center(
                  child: Text(
                    'streak unavailable',
                    style: GoogleFonts.jetBrainsMono(
                      fontSize: 10,
                      color: Colors.white.withOpacity(0.5),
                    ),
                  ),
                ),
              );
            }
            return LeetCodeHeatmap(
              calendar: data,
              daysBack: 182,
            );
          },
        ),
      ],
    );
  }
}

class _RoleTypewriter extends StatefulWidget {
  const _RoleTypewriter({required this.accent});
  final Color accent;

  static const roles = [
    'Flutter apps',
    'Spring Boot backends',
    'AI-powered platforms',
    'pixel-perfect UIs',
  ];

  @override
  State<_RoleTypewriter> createState() => _RoleTypewriterState();
}

class _RoleTypewriterState extends State<_RoleTypewriter> {
  Timer? _timer;
  int _roleIndex = 0;
  int _chars = 0;
  bool _erasing = false;

  @override
  void initState() {
    super.initState();
    _tick();
  }

  void _tick() {
    final role = _RoleTypewriter.roles[_roleIndex];
    Duration delay;
    if (!_erasing) {
      if (_chars < role.length) {
        _chars++;
        delay = const Duration(milliseconds: 65);
      } else {
        _erasing = true;
        delay = const Duration(milliseconds: 1500);
      }
    } else {
      if (_chars > 0) {
        _chars--;
        delay = const Duration(milliseconds: 28);
      } else {
        _erasing = false;
        _roleIndex = (_roleIndex + 1) % _RoleTypewriter.roles.length;
        delay = const Duration(milliseconds: 300);
      }
    }
    _timer = Timer(delay, () {
      if (mounted) setState(_tick);
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final role = _RoleTypewriter.roles[_roleIndex].substring(0, _chars);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'I build',
          style: GoogleFonts.jetBrainsMono(
            fontSize: 12,
            color: Colors.white.withOpacity(0.8),
          ),
        ),
        const SizedBox(height: 2),
        Row(
          children: [
            Flexible(
              child: Text(
                role,
                maxLines: 1,
                overflow: TextOverflow.clip,
                style: GoogleFonts.jetBrainsMono(
                  fontSize: 13,
                  fontWeight: FontWeight.w700,
                  color: Colors.white,
                ),
              ),
            ),
            _BlinkingCaret(color: widget.accent),
          ],
        ),
      ],
    );
  }
}

class _BlinkingCaret extends StatefulWidget {
  const _BlinkingCaret({required this.color});
  final Color color;

  @override
  State<_BlinkingCaret> createState() => _BlinkingCaretState();
}

class _BlinkingCaretState extends State<_BlinkingCaret>
    with SingleTickerProviderStateMixin {
  late final AnimationController _blink;

  @override
  void initState() {
    super.initState();
    _blink = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 600),
    )..repeat(reverse: true);
  }

  @override
  void dispose() {
    _blink.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return FadeTransition(
      opacity: _blink,
      child: Container(
        height: 15,
        width: 7,
        margin: const EdgeInsets.only(left: 2),
        color: Colors.white,
      ),
    );
  }
}

// ---------------------------------------------------------------- connect

class ConnectCard extends StatelessWidget {
  const ConnectCard({super.key, required this.height, required this.width});
  final double height;
  final double width;

  @override
  Widget build(BuildContext context) {
    final currentState = Provider.of<CurrentState>(context);
    final accent = currentState.defaultColorModel.color;

    return GlassCard(
      height: height,
      width: width,
      accent: accent,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        child: Row(
          children: [
            Bird(width: height * 0.52, height: height * 0.52),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '// say_hi',
                    style: GoogleFonts.jetBrainsMono(
                      fontSize: 10,
                      fontWeight: FontWeight.w600,
                      color: Colors.white.withOpacity(0.85),
                    ),
                  ),
                  const SizedBox(height: 3),
                  AutoSizeText(
                    "Let's connect",
                    maxLines: 1,
                    minFontSize: 12,
                    style: GoogleFonts.spaceGrotesk(
                      fontSize: 19,
                      fontWeight: FontWeight.w700,
                      color: Colors.white,
                    ),
                  ),
                  const SizedBox(height: 10),
                  // Fixed-size tiles can outgrow a narrow card; scale the
                  // whole row down instead of overflowing.
                  FittedBox(
                    fit: BoxFit.scaleDown,
                    child: Row(
                      children: [
                        _SocialTile(
                            asset: 'assets/icons/linkedin.svg', url: linkedIn),
                        _SocialTile(
                            asset: 'assets/icons/github.svg', url: github),
                        _SocialTile(asset: 'assets/icons/x.svg', url: twitter),
                        _SocialTile(
                            asset: 'assets/icons/gmail.svg',
                            url:
                                'https://mail.google.com/mail/?view=cm&fs=1&to=$email'),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _SocialTile extends StatelessWidget {
  const _SocialTile({required this.asset, required this.url});
  final String asset;
  final String url;

  @override
  Widget build(BuildContext context) {
    final currentState = Provider.of<CurrentState>(context, listen: false);
    return Padding(
      padding: const EdgeInsets.only(right: 7),
      child: _HoverScale(
        onTap: () => currentState.launchInBrowser(url),
        child: Container(
          height: 30,
          width: 30,
          padding: const EdgeInsets.all(6),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(9),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withOpacity(0.18),
                blurRadius: 6,
                offset: const Offset(0, 2),
              ),
            ],
          ),
          child: SvgPicture.asset(asset),
        ),
      ),
    );
  }
}

// --------------------------------------------------------------- theme lab

class ThemeLabCard extends StatelessWidget {
  const ThemeLabCard({super.key, required this.height, required this.width});
  final double height;
  final double width;

  @override
  Widget build(BuildContext context) {
    final currentState = Provider.of<CurrentState>(context);
    final accent = currentState.defaultColorModel.color;
    final palette = Data.colorPalette;

    return GlassCard(
      height: height,
      width: width,
      accent: accent,
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              '// sky_lab',
              style: GoogleFonts.jetBrainsMono(
                fontSize: 11,
                fontWeight: FontWeight.w600,
                color: Colors.white.withOpacity(0.85),
              ),
            ),
            const SizedBox(height: 6),
            AutoSizeText(
              'Paint the sky',
              maxLines: 1,
              style: GoogleFonts.spaceGrotesk(
                fontSize: 22,
                fontWeight: FontWeight.w700,
                color: Colors.white,
              ),
            ),
            const SizedBox(height: 14),
            Expanded(
              child: GridView.count(
                crossAxisCount: 2,
                physics: const NeverScrollableScrollPhysics(),
                mainAxisSpacing: 10,
                crossAxisSpacing: 10,
                childAspectRatio: 1.5,
                children: [
                  for (final model in palette)
                    _SkyTile(
                      model: model,
                      selected:
                          currentState.defaultColorModel.color == model.color,
                      onTap: () => currentState.changeTheme(model),
                    ),
                ],
              ),
            ),
            Text(
              '> repaints the entire OS',
              style: GoogleFonts.jetBrainsMono(
                fontSize: 9.5,
                color: Colors.white.withOpacity(0.65),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _SkyTile extends StatelessWidget {
  const _SkyTile({
    required this.model,
    required this.selected,
    required this.onTap,
  });

  final dynamic model; // ColorModel
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return _HoverScale(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 250),
        curve: Curves.easeOut,
        decoration: BoxDecoration(
          gradient: model.gradient,
          borderRadius: BorderRadius.circular(13),
          border: Border.all(
            color: selected ? Colors.white : Colors.white.withOpacity(0.25),
            width: selected ? 2.2 : 1,
          ),
          boxShadow: selected
              ? [
                  BoxShadow(
                    color: (model.color as Color).withOpacity(0.55),
                    blurRadius: 14,
                    spreadRadius: -2,
                  ),
                ]
              : const [],
        ),
        child: selected
            ? const Center(
                child: Icon(Icons.check_rounded, color: Colors.white, size: 18))
            : null,
      ),
    );
  }
}

// ------------------------------------------------------------------ quote

class QuoteCard extends StatelessWidget {
  const QuoteCard({super.key, required this.height, required this.width});
  final double height;
  final double width;

  @override
  Widget build(BuildContext context) {
    final currentState = Provider.of<CurrentState>(context);
    final accent = currentState.defaultColorModel.color;

    return GlassCard(
      height: height,
      width: width,
      accent: accent,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              '“',
              style: GoogleFonts.spaceGrotesk(
                fontSize: 34,
                height: 0.9,
                fontWeight: FontWeight.w700,
                color: Colors.white,
              ),
            ),
            Expanded(
              child: AutoSizeText(
                "Don't run after success. Run after perfection — success will follow.",
                minFontSize: 10,
                style: GoogleFonts.spaceGrotesk(
                  fontSize: 14,
                  height: 1.25,
                  fontWeight: FontWeight.w500,
                  color: Colors.white,
                ),
              ),
            ),
            Align(
              alignment: Alignment.bottomRight,
              child: Text(
                '— Baba Ranchhoddas',
                style: GoogleFonts.jetBrainsMono(
                  fontSize: 9.5,
                  color: Colors.white.withOpacity(0.7),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

// ----------------------------------------------------------------- shared

class _HoverScale extends StatefulWidget {
  const _HoverScale({required this.child, required this.onTap});
  final Widget child;
  final VoidCallback onTap;

  @override
  State<_HoverScale> createState() => _HoverScaleState();
}

class _HoverScaleState extends State<_HoverScale> {
  bool _hovered = false;

  @override
  Widget build(BuildContext context) {
    return MouseRegion(
      cursor: SystemMouseCursors.click,
      onEnter: (_) => setState(() => _hovered = true),
      onExit: (_) => setState(() => _hovered = false),
      child: GestureDetector(
        onTap: widget.onTap,
        child: AnimatedScale(
          scale: _hovered ? 1.12 : 1.0,
          duration: const Duration(milliseconds: 150),
          child: widget.child,
        ),
      ),
    );
  }
}

class _PulseDot extends StatefulWidget {
  const _PulseDot();

  @override
  State<_PulseDot> createState() => _PulseDotState();
}

class _PulseDotState extends State<_PulseDot>
    with SingleTickerProviderStateMixin {
  late final AnimationController _pulse;

  @override
  void initState() {
    super.initState();
    _pulse = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1100),
    )..repeat(reverse: true);
  }

  @override
  void dispose() {
    _pulse.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _pulse,
      builder: (context, _) => Container(
        height: 8,
        width: 8,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          color: const Color(0xFF3DDC84),
          boxShadow: [
            BoxShadow(
              color: const Color(0xFF3DDC84)
                  .withOpacity(0.25 + 0.55 * _pulse.value),
              blurRadius: 6 + 6 * _pulse.value,
              spreadRadius: 1 + 1.5 * _pulse.value,
            ),
          ],
        ),
      ),
    );
  }
}

class _ShimmerText extends StatefulWidget {
  const _ShimmerText(this.text, {required this.style, required this.accent});
  final String text;
  final TextStyle style;
  final Color accent;

  @override
  State<_ShimmerText> createState() => _ShimmerTextState();
}

class _ShimmerTextState extends State<_ShimmerText>
    with SingleTickerProviderStateMixin {
  late final AnimationController _sweep;

  @override
  void initState() {
    super.initState();
    _sweep = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 2600),
    )..repeat();
  }

  @override
  void dispose() {
    _sweep.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _sweep,
      builder: (context, _) => ShaderMask(
        blendMode: BlendMode.srcIn,
        shaderCallback: (bounds) => LinearGradient(
          transform: _SlidingGradient(_sweep.value),
          colors: [
            Colors.white,
            widget.accent,
            Colors.white,
          ],
          stops: const [0.35, 0.5, 0.65],
        ).createShader(bounds),
        child: AutoSizeText(
          widget.text,
          maxLines: 2,
          minFontSize: 18,
          style: widget.style,
        ),
      ),
    );
  }
}

class _SlidingGradient extends GradientTransform {
  const _SlidingGradient(this.progress);
  final double progress;

  @override
  Matrix4? transform(Rect bounds, {TextDirection? textDirection}) {
    return Matrix4.translationValues(
        bounds.width * (progress * 3 - 1.5), 0, 0);
  }
}
