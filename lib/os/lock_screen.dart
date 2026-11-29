import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:portfolio/Providers/current_state.dart';
import 'package:portfolio/const/data.dart';
import 'package:provider/provider.dart';

/// Lock screen with a live clock, notifications and swipe-up to unlock.
class LockScreen extends StatefulWidget {
  const LockScreen({super.key});

  @override
  State<LockScreen> createState() => _LockScreenState();
}

class _LockScreenState extends State<LockScreen> {
  Timer? _timer;
  DateTime _now = DateTime.now();
  double _dragOffset = 0;

  static const _weekdays = [
    'Monday', 'Tuesday', 'Wednesday', 'Thursday',
    'Friday', 'Saturday', 'Sunday',
  ];
  static const _months = [
    'January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December',
  ];

  @override
  void initState() {
    super.initState();
    _timer = Timer.periodic(const Duration(seconds: 1), (_) {
      if (mounted) setState(() => _now = DateTime.now());
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  String get _time {
    final h = _now.hour % 12 == 0 ? 12 : _now.hour % 12;
    final m = _now.minute.toString().padLeft(2, '0');
    return '$h:$m';
  }

  String get _date =>
      '${_weekdays[_now.weekday - 1]}, ${_months[_now.month - 1]} ${_now.day}';

  void _onDragUpdate(DragUpdateDetails details) {
    setState(() {
      _dragOffset = (_dragOffset + details.delta.dy).clamp(-160.0, 0.0);
    });
  }

  void _onDragEnd(DragEndDetails details) {
    final flungUp = (details.primaryVelocity ?? 0) < -300;
    if (_dragOffset < -80 || flungUp) {
      Provider.of<CurrentState>(context, listen: false).unlockPhone();
    } else {
      setState(() => _dragOffset = 0);
    }
  }

  @override
  Widget build(BuildContext context) {
    final currentState = Provider.of<CurrentState>(context);

    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onVerticalDragUpdate: _onDragUpdate,
      onVerticalDragEnd: _onDragEnd,
      onTap: () {}, // absorb taps so apps below never receive them
      child: Container(
        decoration: BoxDecoration(
          gradient: currentState.defaultColorModel.gradient,
        ),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 120),
          transform: Matrix4.translationValues(0, _dragOffset * 0.6, 0),
          child: Column(
            children: [
              const SizedBox(height: 64),
              Icon(Icons.lock_outline_rounded,
                  color: Colors.white.withOpacity(0.9), size: 22),
              const SizedBox(height: 8),
              Text(
                _time,
                style: GoogleFonts.exo(
                  fontSize: 64,
                  height: 1.05,
                  fontWeight: FontWeight.w600,
                  color: Colors.white,
                ),
              ),
              Text(
                _date,
                style: GoogleFonts.exo(
                  fontSize: 15,
                  fontWeight: FontWeight.w500,
                  color: Colors.white.withOpacity(0.85),
                ),
              ),
              const SizedBox(height: 28),
              Expanded(
                child: ListView(
                  padding: const EdgeInsets.symmetric(horizontal: 14),
                  physics: const NeverScrollableScrollPhysics(),
                  children: [
                    _NotificationCard(
                      icon: Icons.emoji_events,
                      iconColor: const Color(0xFFD7FF3E),
                      app: 'Achievements',
                      title: 'Won ${achievements.first.title}',
                      body: achievements.first.prize != null
                          ? 'Prize: ${achievements.first.prize}'
                          : achievements.first.date,
                      delay: 200.ms,
                    ),
                    _NotificationCard(
                      icon: Icons.rocket_launch,
                      iconColor: const Color(0xFF00D4FF),
                      app: 'Projects',
                      title: 'New project shipped 🚀',
                      body: Data.javaProjects.first.title,
                      delay: 350.ms,
                    ),
                    _NotificationCard(
                      icon: Icons.waving_hand,
                      iconColor: const Color(0xFF6C63FF),
                      app: 'Messages',
                      title: 'Atharva',
                      body: "Hey! Swipe up to explore my portfolio 👆",
                      delay: 500.ms,
                    ),
                  ],
                ),
              ),
              Text(
                'Swipe up to unlock',
                style: GoogleFonts.exo(
                  fontSize: 13,
                  fontWeight: FontWeight.w500,
                  color: Colors.white.withOpacity(0.9),
                ),
              )
                  .animate(onPlay: (c) => c.repeat(reverse: true))
                  .fadeIn(duration: 900.ms)
                  .then()
                  .fadeOut(duration: 900.ms),
              const SizedBox(height: 6),
              Icon(Icons.keyboard_arrow_up_rounded,
                      color: Colors.white.withOpacity(0.9), size: 26)
                  .animate(onPlay: (c) => c.repeat(reverse: true))
                  .moveY(begin: 4, end: -4, duration: 900.ms),
              const SizedBox(height: 10),
              // home indicator bar
              Container(
                height: 5,
                width: 120,
                margin: const EdgeInsets.only(bottom: 10),
                decoration: BoxDecoration(
                  color: Colors.white.withOpacity(0.85),
                  borderRadius: BorderRadius.circular(3),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _NotificationCard extends StatelessWidget {
  const _NotificationCard({
    required this.icon,
    required this.iconColor,
    required this.app,
    required this.title,
    required this.body,
    required this.delay,
  });

  final IconData icon;
  final Color iconColor;
  final String app;
  final String title;
  final String body;
  final Duration delay;

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(18),
        child: DecoratedBox(
          // Translucent fill instead of a live BackdropFilter blur: over the
          // colorful gradient it reads the same, but avoids re-blurring every
          // frame while the cards slide during the unlock transition.
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(18),
            color: Colors.white.withOpacity(0.18),
            border: Border.all(color: Colors.white.withOpacity(0.22)),
          ),
          child: Container(
            padding: const EdgeInsets.all(12),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  height: 34,
                  width: 34,
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(9),
                  ),
                  child: Icon(icon, color: iconColor, size: 20),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(
                            app.toUpperCase(),
                            style: GoogleFonts.exo(
                              fontSize: 10,
                              letterSpacing: 1,
                              fontWeight: FontWeight.w700,
                              color: Colors.white.withOpacity(0.75),
                            ),
                          ),
                          Text(
                            'now',
                            style: GoogleFonts.exo(
                              fontSize: 10,
                              color: Colors.white.withOpacity(0.65),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 3),
                      Text(
                        title,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.exo(
                          fontSize: 13,
                          fontWeight: FontWeight.w700,
                          color: Colors.white,
                        ),
                      ),
                      if (body.isNotEmpty)
                        Text(
                          body,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.exo(
                            fontSize: 12,
                            color: Colors.white.withOpacity(0.9),
                          ),
                        ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    )
        .animate()
        .fadeIn(delay: delay, duration: 400.ms)
        .moveY(begin: 18, end: 0, delay: delay, duration: 400.ms);
  }
}
