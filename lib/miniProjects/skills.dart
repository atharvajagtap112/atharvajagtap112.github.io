import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:portfolio/const/data.dart';
import 'package:portfolio/Models/skill_model.dart';
import 'package:portfolio/widgets/ascii_glitch_ripple.dart';
import 'package:rive/rive.dart';

const _kGround = Color(0xFF0A1930);

/// Colour belongs to the group, not to the skill — and it only surfaces while
/// that group is selected. Nothing here is tinted at rest.
const _kGroupAccents = {
  'client': Color(0xFFD7FF3E), // lime
  'server': Color(0xFFB9A7FF), // periwinkle
  'data': Color(0xFF8FE3C4), // mint
  'tooling': Color(0xFFE8B08A), // clay
  'languages': Color(0xFFFFD66B), // butter
  'design': Color(0xFFF5A3C7), // blush
};

// Tier is the whole hierarchy: bigger, heavier and brighter means more used.
double _sizeFor(int tier) => tier == 1 ? 30 : (tier == 2 ? 20 : 14);
FontWeight _weightFor(int tier) =>
    tier == 1 ? FontWeight.w700 : (tier == 2 ? FontWeight.w600 : FontWeight.w500);
double _restOpacityFor(int tier) => tier == 1 ? 1.0 : (tier == 2 ? 0.60 : 0.36);

class Skills extends StatefulWidget {
  const Skills({super.key});

  @override
  State<Skills> createState() => _SkillsState();
}

class _SkillsState extends State<Skills> with SingleTickerProviderStateMixin {
  late final AnimationController _enter;
  String? _selected;

  @override
  void initState() {
    super.initState();
    // ponytail: the whole map resolves in 700ms regardless of how many skills
    // there are — the old version staggered by index and took 2.8s to finish.
    _enter = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 700),
    )..forward();
  }

  @override
  void dispose() {
    _enter.dispose();
    super.dispose();
  }

  /// Tier 1 lands first, then 2, then 3 — the stack you actually work in
  /// resolves before the long tail fills in behind it.
  Animation<double> _entranceFor(int tier) {
    // Each tier travels the same fraction of the run. Ending every interval at
    // 1.0 gave tier 3 barely half the time tier 1 got, so the tail snapped in.
    const span = 0.66;
    final start = tier == 1 ? 0.0 : (tier == 2 ? 0.17 : 0.34);
    return CurvedAnimation(
      parent: _enter,
      curve: Interval(start, start + span, curve: Curves.easeOutCubic),
    );
  }

  @override
  Widget build(BuildContext context) {
    final groupCount = skills.map((s) => s.group).toSet().length;
    final selectedCount =
        _selected == null ? 0 : skills.where((s) => s.group == _selected).length;

    return Scaffold(
      backgroundColor: _kGround,
      body: GestureDetector(
        // Tapping the ground clears the selection.
        onTap: () => setState(() => _selected = null),
        behavior: HitTestBehavior.opaque,
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(20, 16, 20, 36),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.center,
                children: [
                  const SizedBox(
                    height: 92,
                    width: 92,
                    child: RiveAnimation.asset('assets/rive/robot.riv'),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          '${skills.length} tools   ·   $groupCount areas',
                          style: GoogleFonts.spaceGrotesk(
                            fontSize: 15,
                            fontWeight: FontWeight.w700,
                            letterSpacing: -0.3,
                            color: Colors.white,
                          ),
                        ),
                        const SizedBox(height: 4),
                        // The hint doubles as the selection readout, so the
                        // tap affordance is never a hidden feature.
                        AnimatedSwitcher(
                          duration: const Duration(milliseconds: 200),
                          child: _selected == null
                              ? Text(
                                  'tap one to see what it groups with',
                                  key: const ValueKey('hint'),
                                  style: GoogleFonts.jetBrainsMono(
                                    fontSize: 10.5,
                                    color: Colors.white.withOpacity(0.45),
                                  ),
                                )
                              : Text(
                                  '$_selected · $selectedCount',
                                  key: ValueKey(_selected),
                                  style: GoogleFonts.jetBrainsMono(
                                    fontSize: 10.5,
                                    fontWeight: FontWeight.w600,
                                    color: _kGroupAccents[_selected] ??
                                        Colors.white,
                                  ),
                                ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 26),
              Wrap(
                spacing: 14,
                runSpacing: 10,
                crossAxisAlignment: WrapCrossAlignment.end,
                children: [
                  for (final skill in skills)
                    _SkillWord(
                      skill: skill,
                      selectedGroup: _selected,
                      entrance: _entranceFor(skill.tier),
                      onTap: () => setState(
                        () => _selected =
                            _selected == skill.group ? null : skill.group,
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 34),
              Divider(color: Colors.white.withOpacity(0.10), height: 1),
              const SizedBox(height: 18),
              Text(
                'Languages',
                style: GoogleFonts.jetBrainsMono(
                  fontSize: 10.5,
                  fontWeight: FontWeight.w600,
                  letterSpacing: 0.6,
                  color: Colors.white.withOpacity(0.45),
                ),
              ),
              const SizedBox(height: 8),
              // Three names is a sentence, not a grid of cards.
              Text(
                languages.map((l) => l.skillName).join('   ·   '),
                style: GoogleFonts.spaceGrotesk(
                  fontSize: 17,
                  fontWeight: FontWeight.w600,
                  letterSpacing: -0.2,
                  color: Colors.white.withOpacity(0.80),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _SkillWord extends StatefulWidget {
  const _SkillWord({
    required this.skill,
    required this.selectedGroup,
    required this.entrance,
    required this.onTap,
  });

  final SkillsModel skill;
  final String? selectedGroup;
  final Animation<double> entrance;
  final VoidCallback onTap;

  @override
  State<_SkillWord> createState() => _SkillWordState();
}

class _SkillWordState extends State<_SkillWord> {
  bool _hovered = false;

  @override
  Widget build(BuildContext context) {
    final skill = widget.skill;
    final selected = widget.selectedGroup;
    final inGroup = selected != null && skill.group == selected;

    final Color color;
    if (selected == null) {
      color = Colors.white.withOpacity(
        _hovered ? 1.0 : _restOpacityFor(skill.tier),
      );
    } else if (inGroup) {
      color = _kGroupAccents[skill.group] ?? Colors.white;
    } else {
      // Everything outside the cluster recedes but stays legible enough to read.
      color = Colors.white.withOpacity(0.13);
    }

    return AnimatedBuilder(
      animation: widget.entrance,
      builder: (context, child) {
        final t = widget.entrance.value;
        return Opacity(
          opacity: t,
          child: Transform.translate(offset: Offset(0, 6 * (1 - t)), child: child),
        );
      },
      child: Semantics(
        button: true,
        label: '${skill.skillName}, ${skill.group}',
        child: AnimatedDefaultTextStyle(
          duration: const Duration(milliseconds: 240),
          curve: Curves.easeOut,
          style: GoogleFonts.spaceGrotesk(
            fontSize: _sizeFor(skill.tier),
            fontWeight: _weightFor(skill.tier),
            height: 1.1,
            letterSpacing: _sizeFor(skill.tier) * -0.025,
            color: color,
          ).copyWith(
            // Space Grotesk has no box-drawing or block glyphs, so the ripple's
            // ░▒▓█╬╠╣ would render as tofu. JetBrains Mono carries the whole
            // range and is already loaded on this screen.
            fontFamilyFallback: [GoogleFonts.jetBrainsMono().fontFamily!],
          ),
          child: AsciiGlitchRipple(
            text: skill.skillName,
            onTap: widget.onTap,
            onHoverChange: (h) => setState(() => _hovered = h),
          ),
        ),
      ),
    );
  }
}
