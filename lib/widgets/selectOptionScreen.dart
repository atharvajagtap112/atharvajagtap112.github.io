import 'dart:math';
import 'dart:ui';

import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:portfolio/Providers/current_state.dart';
import 'package:portfolio/const/data.dart';
import 'package:provider/provider.dart';

/// Project-category chooser: two full-height hero cards (Flutter / Java),
/// each with its own accent, a slow drifting glow and an editorial count.
/// Calm-premium — same glass language as the project cards, no beams/particles.
class Selectoptionscreen extends StatelessWidget {
  const Selectoptionscreen({super.key});

  @override
  Widget build(BuildContext context) {
    final currentState = Provider.of<CurrentState>(context, listen: false);
    final categories = Data.selectProjectList;

    void open(int i) {
      currentState.title = categories[i].projectName;
      currentState.appbarColor(const Color(0xFF0A0E17));
      currentState.changeScreen(categories[i].screen, false);
    }

    return Scaffold(
      backgroundColor: const Color(0xFF0A0E17),
      body: DecoratedBox(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [Color(0xFF10151F), Color(0xFF0A0E17)],
          ),
        ),
        child: SafeArea(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Two tracks. Pick one.',
                  style: GoogleFonts.poppins(
                    fontSize: 20,
                    fontWeight: FontWeight.w700,
                    color: Colors.white,
                  ),
                ).animate().fadeIn(duration: 400.ms).moveY(begin: 10, end: 0),
                const SizedBox(height: 2),
                Text(
                  'Explore what I build across mobile and the full stack.',
                  style: GoogleFonts.inter(
                    fontSize: 12.5,
                    height: 1.4,
                    color: Colors.white.withOpacity(0.6),
                  ),
                ).animate().fadeIn(delay: 80.ms, duration: 400.ms),
                const SizedBox(height: 16),
                Expanded(
                  child: _CategoryCard(
                    index: 0,
                    title: 'Flutter Projects',
                    subtitle: 'Cross-platform mobile apps, shipped to the Play Store.',
                    count: Data.projects.length,
                    accent: const Color(0xFF13B9FD),
                    icon: Icons.phone_iphone_rounded,
                    tech: const ['Flutter', 'Firebase', 'Dart'],
                    onTap: () => open(0),
                  ),
                ),
                const SizedBox(height: 14),
                Expanded(
                  child: _CategoryCard(
                    index: 1,
                    title: 'Java Full Stack',
                    subtitle: 'AI-powered systems, microservices & real-time platforms.',
                    count: Data.javaProjects.length,
                    accent: const Color(0xFF34D399),
                    icon: Icons.dns_rounded,
                    tech: const ['Spring Boot', 'React', 'Microservices'],
                    onTap: () => open(1),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _CategoryCard extends StatefulWidget {
  const _CategoryCard({
    required this.index,
    required this.title,
    required this.subtitle,
    required this.count,
    required this.accent,
    required this.icon,
    required this.tech,
    required this.onTap,
  });

  final int index;
  final String title;
  final String subtitle;
  final int count;
  final Color accent;
  final IconData icon;
  final List<String> tech;
  final VoidCallback onTap;

  @override
  State<_CategoryCard> createState() => _CategoryCardState();
}

class _CategoryCardState extends State<_CategoryCard>
    with SingleTickerProviderStateMixin {
  late final AnimationController _drift;
  bool _pressed = false;

  @override
  void initState() {
    super.initState();
    _drift = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 18),
    )..repeat();
  }

  @override
  void dispose() {
    _drift.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final accent = widget.accent;

    final card = GestureDetector(
      onTapDown: (_) => setState(() => _pressed = true),
      onTapUp: (_) => setState(() => _pressed = false),
      onTapCancel: () => setState(() => _pressed = false),
      onTap: widget.onTap,
      child: AnimatedScale(
        scale: _pressed ? 0.98 : 1,
        duration: const Duration(milliseconds: 150),
        curve: Curves.easeOut,
        child: RepaintBoundary(
          child: ClipRRect(
            borderRadius: BorderRadius.circular(26),
            child: Stack(
              children: [
                // Isolated frosted base.
                Positioned.fill(
                  child: RepaintBoundary(
                    child: BackdropFilter(
                      filter: ImageFilter.blur(sigmaX: 6, sigmaY: 6),
                      child: const SizedBox.expand(),
                    ),
                  ),
                ),
                // Accent-tinted glass + slow drifting glow.
                Positioned.fill(
                  child: RepaintBoundary(
                    child: AnimatedBuilder(
                      animation: _drift,
                      builder: (context, _) {
                        final t = _drift.value * 2 * pi;
                        return DecoratedBox(
                          decoration: BoxDecoration(
                            gradient: LinearGradient(
                              begin: Alignment.topLeft,
                              end: Alignment.bottomRight,
                              colors: [
                                accent.withOpacity(0.18),
                                Colors.white.withOpacity(0.03),
                              ],
                            ),
                          ),
                          child: DecoratedBox(
                            decoration: BoxDecoration(
                              gradient: RadialGradient(
                                center: Alignment(sin(t) * 0.8, cos(t * 0.8) * 0.8),
                                radius: 1.1,
                                colors: [
                                  accent.withOpacity(0.22),
                                  accent.withOpacity(0.0),
                                ],
                              ),
                            ),
                          ),
                        );
                      },
                    ),
                  ),
                ),
                // Hairline edge.
                Positioned.fill(
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(26),
                      border: Border.all(color: accent.withOpacity(0.35)),
                    ),
                  ),
                ),
                // Content.
                Padding(
                  padding: const EdgeInsets.all(20),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Container(
                            padding: const EdgeInsets.all(11),
                            decoration: BoxDecoration(
                              color: accent.withOpacity(0.2),
                              borderRadius: BorderRadius.circular(15),
                              border: Border.all(color: accent.withOpacity(0.35)),
                            ),
                            child: Icon(widget.icon, color: Colors.white, size: 24),
                          ),
                          const Spacer(),
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.end,
                            children: [
                              Text(
                                widget.count.toString().padLeft(2, '0'),
                                style: GoogleFonts.poppins(
                                  fontSize: 44,
                                  height: 1,
                                  fontWeight: FontWeight.w700,
                                  color: accent.withOpacity(0.9),
                                ),
                              ),
                              Text(
                                'PROJECTS',
                                style: GoogleFonts.inter(
                                  fontSize: 9,
                                  letterSpacing: 2,
                                  fontWeight: FontWeight.w600,
                                  color: Colors.white.withOpacity(0.55),
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                      const Spacer(),
                      Text(
                        widget.title,
                        style: GoogleFonts.poppins(
                          fontSize: 23,
                          fontWeight: FontWeight.w700,
                          color: Colors.white,
                          height: 1.1,
                        ),
                      ),
                      const SizedBox(height: 6),
                      Text(
                        widget.subtitle,
                        style: GoogleFonts.inter(
                          fontSize: 13,
                          height: 1.45,
                          color: Colors.white.withOpacity(0.72),
                        ),
                      ),
                      const SizedBox(height: 14),
                      Wrap(
                        spacing: 7,
                        runSpacing: 7,
                        children: [
                          for (final t in widget.tech)
                            Container(
                              padding: const EdgeInsets.symmetric(
                                  horizontal: 10, vertical: 5),
                              decoration: BoxDecoration(
                                color: Colors.white.withOpacity(0.08),
                                borderRadius: BorderRadius.circular(20),
                                border:
                                    Border.all(color: Colors.white.withOpacity(0.12)),
                              ),
                              child: Text(
                                t,
                                style: GoogleFonts.inter(
                                  fontSize: 11.5,
                                  color: Colors.white.withOpacity(0.85),
                                  fontWeight: FontWeight.w500,
                                ),
                              ),
                            ),
                        ],
                      ),
                      const SizedBox(height: 16),
                      Row(
                        children: [
                          Text(
                            'Explore',
                            style: GoogleFonts.inter(
                              fontSize: 13,
                              fontWeight: FontWeight.w600,
                              color: accent,
                            ),
                          ),
                          const SizedBox(width: 6),
                          Icon(Icons.arrow_forward_rounded,
                              size: 17, color: accent),
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );

    final delay = (150 + 120 * widget.index).ms;
    return card
        .animate()
        .fadeIn(delay: delay, duration: 450.ms)
        .moveY(begin: 24, end: 0, delay: delay, duration: 450.ms);
  }
}
