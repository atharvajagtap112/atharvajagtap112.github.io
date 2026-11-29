import 'dart:math';
import 'dart:ui';

import 'package:flutter/material.dart';

/// Quiet glass shell for the desktop cards around the phone.
///
/// No cursor tracking — just frosted glass with a hairline edge, a very slow
/// ambient color drift inside (tinted by the active sky theme), and a gentle
/// lift on hover.
class GlassCard extends StatefulWidget {
  const GlassCard({
    super.key,
    required this.height,
    required this.width,
    required this.accent,
    required this.child,
  });

  final double height;
  final double width;
  final Color accent;
  final Widget child;

  @override
  State<GlassCard> createState() => _GlassCardState();
}

class _GlassCardState extends State<GlassCard>
    with SingleTickerProviderStateMixin {
  late final AnimationController _drift;
  bool _hovered = false;

  @override
  void initState() {
    super.initState();
    _drift = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 16),
    )..repeat();
  }

  @override
  void dispose() {
    _drift.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return RepaintBoundary(
      child: MouseRegion(
      onEnter: (_) => setState(() => _hovered = true),
      onExit: (_) => setState(() => _hovered = false),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 250),
        curve: Curves.easeOut,
        height: widget.height,
        width: widget.width,
        transform:
            Matrix4.translationValues(0, _hovered ? -5 : 0, 0),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(24),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(_hovered ? 0.22 : 0.10),
              blurRadius: _hovered ? 26 : 14,
              offset: const Offset(0, 10),
            ),
          ],
        ),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(24),
          child: Stack(
            fit: StackFit.expand,
            children: [
              // Isolated so the ambient drift on top can't force the (costly)
              // blur to recompute; sigma kept modest for web performance.
              RepaintBoundary(
                child: BackdropFilter(
                  filter: ImageFilter.blur(sigmaX: 6, sigmaY: 6),
                  child: const SizedBox.expand(),
                ),
              ),
              DecoratedBox(
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(24),
                  gradient: LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [
                      Colors.white.withOpacity(0.40),
                      Colors.white.withOpacity(0.12),
                    ],
                  ),
                  border: Border.all(
                    color: Colors.white.withOpacity(0.35),
                    width: 1,
                  ),
                ),
              ),
              // slow ambient tint drifting through the glass (its own layer)
              IgnorePointer(
                child: RepaintBoundary(
                  child: AnimatedBuilder(
                    animation: _drift,
                    builder: (context, _) {
                      final t = _drift.value * 2 * pi;
                      return DecoratedBox(
                        decoration: BoxDecoration(
                          gradient: RadialGradient(
                            center:
                                Alignment(sin(t) * 0.7, cos(t * 0.7) * 0.7),
                            radius: 1.3,
                            colors: [
                              widget.accent.withOpacity(0.14),
                              widget.accent.withOpacity(0.0),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
                ),
              ),
              widget.child,
            ],
          ),
        ),
      ),
      ),
    );
  }
}
