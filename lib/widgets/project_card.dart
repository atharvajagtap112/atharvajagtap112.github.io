import 'dart:ui';

import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:url_launcher/url_launcher.dart';

/// A single external link shown as a pill on an expanded [ProjectCard].
class ProjectLink {
  const ProjectLink(this.label, this.icon, this.url);
  final String label;
  final IconData icon;
  final String url;
}

/// Calm glass project card used by both the Flutter and Java project screens.
///
/// Same visual language as [GlassCard]: one isolated blur (no stacked
/// BackdropFilters), a hairline accent edge, no beams/particles/parallax.
/// Collapsed shows title + a preview of the tech stack; tap to reveal the
/// description, remaining tech, bullets and links.
class ProjectCard extends StatefulWidget {
  const ProjectCard({
    super.key,
    required this.title,
    required this.accent,
    required this.techStack,
    required this.description,
    required this.bulletPoints,
    required this.links,
    this.index = 0,
  });

  final String title;
  final Color accent;
  final List<String> techStack;
  final String description;
  final List<String> bulletPoints;
  final List<ProjectLink> links;
  final int index;

  @override
  State<ProjectCard> createState() => _ProjectCardState();
}

class _ProjectCardState extends State<ProjectCard> {
  bool _expanded = false;

  static const _collapsedTechCount = 5;

  Future<void> _launch(String url) async {
    if (url.isEmpty) return;
    final uri = Uri.parse(url);
    if (!await launchUrl(uri, mode: LaunchMode.externalApplication)) {
      debugPrint('Could not launch $url');
    }
  }

  @override
  Widget build(BuildContext context) {
    final accent = widget.accent;

    final card = RepaintBoundary(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(22),
          child: Stack(
            children: [
              // Single isolated blur — kept modest for web/phone, never nested.
              Positioned.fill(
                child: RepaintBoundary(
                  child: BackdropFilter(
                    filter: ImageFilter.blur(sigmaX: 6, sigmaY: 6),
                    child: const SizedBox.expand(),
                  ),
                ),
              ),
              DecoratedBox(
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(22),
                  gradient: LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [
                      Colors.white.withOpacity(0.10),
                      Colors.white.withOpacity(0.035),
                    ],
                  ),
                  border: Border.all(color: accent.withOpacity(0.25)),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    GestureDetector(
                      behavior: HitTestBehavior.opaque,
                      onTap: () => setState(() => _expanded = !_expanded),
                      child: Padding(
                        padding: const EdgeInsets.fromLTRB(16, 16, 12, 14),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Container(
                                  width: 10,
                                  height: 10,
                                  decoration: BoxDecoration(
                                    color: accent,
                                    shape: BoxShape.circle,
                                  ),
                                ),
                                const SizedBox(width: 10),
                                Expanded(
                                  child: Text(
                                    widget.title,
                                    style: GoogleFonts.poppins(
                                      fontSize: 16,
                                      fontWeight: FontWeight.w600,
                                      color: Colors.white,
                                      height: 1.25,
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 6),
                                AnimatedRotation(
                                  turns: _expanded ? 0.5 : 0,
                                  duration: const Duration(milliseconds: 220),
                                  child: Icon(
                                    Icons.keyboard_arrow_down_rounded,
                                    color: Colors.white.withOpacity(0.7),
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 12),
                            _TechChips(
                              tech: widget.techStack,
                              accent: accent,
                              max: _expanded ? null : _collapsedTechCount,
                            ),
                          ],
                        ),
                      ),
                    ),
                    AnimatedSize(
                      duration: const Duration(milliseconds: 240),
                      curve: Curves.easeOut,
                      alignment: Alignment.topCenter,
                      child: _expanded
                          ? _buildBody(accent)
                          : const SizedBox(width: double.infinity),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );

    final delay = (60 * widget.index).ms;
    return card
        .animate()
        .fadeIn(delay: delay, duration: 350.ms)
        .moveY(begin: 14, end: 0, delay: delay, duration: 350.ms);
  }

  Widget _buildBody(Color accent) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 0, 16, 18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            widget.description,
            style: GoogleFonts.inter(
              fontSize: 13.5,
              height: 1.55,
              color: Colors.white.withOpacity(0.82),
            ),
          ),
          if (widget.bulletPoints.isNotEmpty) const SizedBox(height: 14),
          for (final point in widget.bulletPoints)
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    margin: const EdgeInsets.only(top: 6, right: 10),
                    width: 6,
                    height: 6,
                    decoration: BoxDecoration(
                      color: accent.withOpacity(0.9),
                      shape: BoxShape.circle,
                    ),
                  ),
                  Expanded(
                    child: Text(
                      point,
                      style: GoogleFonts.inter(
                        fontSize: 13,
                        height: 1.5,
                        color: Colors.white.withOpacity(0.75),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          if (widget.links.isNotEmpty) const SizedBox(height: 6),
          Wrap(
            spacing: 10,
            runSpacing: 10,
            children: [
              for (final link in widget.links)
                _LinkPill(link: link, accent: accent, onTap: () => _launch(link.url)),
            ],
          ),
        ],
      ),
    );
  }
}

class _TechChips extends StatelessWidget {
  const _TechChips({required this.tech, required this.accent, this.max});

  final List<String> tech;
  final Color accent;
  final int? max;

  @override
  Widget build(BuildContext context) {
    final limit = max ?? tech.length;
    final shown = tech.take(limit).toList();
    final hidden = tech.length - shown.length;

    return Wrap(
      spacing: 7,
      runSpacing: 7,
      children: [
        for (final t in shown)
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
            decoration: BoxDecoration(
              color: Colors.white.withOpacity(0.07),
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: Colors.white.withOpacity(0.12)),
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
        if (hidden > 0)
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
            decoration: BoxDecoration(
              color: accent.withOpacity(0.15),
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: accent.withOpacity(0.3)),
            ),
            child: Text(
              '+$hidden',
              style: GoogleFonts.inter(
                fontSize: 11.5,
                color: Colors.white.withOpacity(0.9),
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
      ],
    );
  }
}

class _LinkPill extends StatelessWidget {
  const _LinkPill({required this.link, required this.accent, required this.onTap});

  final ProjectLink link;
  final Color accent;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
        decoration: BoxDecoration(
          color: accent.withOpacity(0.16),
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: accent.withOpacity(0.4)),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(link.icon, size: 16, color: Colors.white.withOpacity(0.9)),
            const SizedBox(width: 7),
            Text(
              link.label,
              style: GoogleFonts.inter(
                fontSize: 12.5,
                fontWeight: FontWeight.w600,
                color: Colors.white,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Shared dark backdrop + scroll container for the project screens.
class ProjectListScaffold extends StatelessWidget {
  const ProjectListScaffold({super.key, required this.children});
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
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
        child: ListView(
          physics: const BouncingScrollPhysics(),
          padding: const EdgeInsets.only(top: 12, bottom: 90),
          children: children,
        ),
      ),
    );
  }
}
