import 'dart:math' as math;

import 'package:flame/components.dart';
import 'package:flame/game.dart';
import 'package:flutter/material.dart';
import 'package:portfolio/Models/colors_model.dart';
import 'package:portfolio/widgets/background/sky_events.dart';

/// Flame-driven life over the painted scene, under the app UI:
///  - bird flocks crossing with real boid dynamics (separation, alignment,
///    cohesion) instead of fixed offsets, every ~45s
///  - fireworks with gravity-affected sparks on festival nights (Diwali
///    window, New Year's Eve) or whenever the terminal `fireworks` command
///    lights the fuse
/// Transparent and non-interactive; theme changes update [SkyLifeGame.model]
/// in place so the game instance (and its state) survives rebuilds.
class SkyLifeLayer extends StatefulWidget {
  const SkyLifeLayer({super.key, required this.colorModel});
  final ColorModel colorModel;

  @override
  State<SkyLifeLayer> createState() => _SkyLifeLayerState();
}

class _SkyLifeLayerState extends State<SkyLifeLayer> {
  late final SkyLifeGame _game = SkyLifeGame(widget.colorModel);

  @override
  void didUpdateWidget(covariant SkyLifeLayer oldWidget) {
    super.didUpdateWidget(oldWidget);
    _game.model = widget.colorModel;
  }

  @override
  Widget build(BuildContext context) {
    return IgnorePointer(child: GameWidget(game: _game));
  }
}

class SkyLifeGame extends FlameGame {
  SkyLifeGame(this.model);
  ColorModel model;

  final _rnd = math.Random();
  double _clock = 0;
  double _nextFlock = 8;
  double _nextRocket = 0;

  @override
  Color backgroundColor() => const Color(0x00000000);

  bool get _festivalNight {
    if (!model.darkSky) return false;
    final n = DateTime.now();
    // ponytail: Diwali dates hardcoded through 2030; extend the table later.
    const diwali = {
      2026: [11, 8],
      2027: [10, 29],
      2028: [10, 17],
      2029: [11, 5],
      2030: [10, 26],
    };
    final d = diwali[n.year];
    final isDiwali =
        d != null && n.month == d[0] && (n.day - d[1]).abs() <= 1;
    final newYear =
        (n.month == 12 && n.day == 31) || (n.month == 1 && n.day == 1);
    return isDiwali || newYear;
  }

  @override
  void update(double dt) {
    super.update(dt);
    _clock += dt;
    if (_clock >= _nextFlock) {
      _nextFlock = _clock + 40 + _rnd.nextDouble() * 25;
      add(BoidFlock());
    }
    final show = _festivalNight ||
        SkyEvents.instance.now < SkyEvents.instance.fireworksUntil;
    if (show && _clock >= _nextRocket) {
      _nextRocket = _clock + 0.9 + _rnd.nextDouble() * 1.6;
      add(FireworkRocket());
    }
  }
}

class _Boid {
  _Boid(this.pos, this.vel);
  final Vector2 pos, vel;
  double phase = math.Random().nextDouble() * math.pi * 2;
}

/// A small flock crossing the sky with classic boid rules, rendered in the
/// same two-arc silhouette style as the rest of the scene.
class BoidFlock extends Component with HasGameReference<SkyLifeGame> {
  final _rnd = math.Random();
  final List<_Boid> boids = [];
  late final bool ltr;
  double life = 0;

  @override
  void onLoad() {
    ltr = _rnd.nextBool();
    final s = game.size;
    final yBase = s.y * (0.12 + _rnd.nextDouble() * 0.30);
    final x0 = ltr ? -60.0 : s.x + 60.0;
    for (var i = 0; i < 11; i++) {
      boids.add(_Boid(
        Vector2(x0 - (ltr ? 1 : -1) * _rnd.nextDouble() * 120,
            yBase + (_rnd.nextDouble() - 0.5) * 70),
        Vector2((ltr ? 1 : -1) * (55 + _rnd.nextDouble() * 15),
            (_rnd.nextDouble() - 0.5) * 12),
      ));
    }
  }

  @override
  void update(double dt) {
    life += dt;
    for (final b in boids) {
      final center = Vector2.zero();
      final heading = Vector2.zero();
      final sep = Vector2.zero();
      var n = 0;
      for (final o in boids) {
        if (identical(o, b)) continue;
        final d = o.pos.distanceTo(b.pos);
        if (d < 90) {
          center.add(o.pos);
          heading.add(o.vel);
          n++;
        }
        if (d < 22 && d > 0.01) {
          sep.add((b.pos - o.pos)..scale(1 / (d * d)));
        }
      }
      if (n > 0) {
        center.scale(1 / n);
        b.vel.add((center - b.pos)..scale(0.6 * dt));
        heading.scale(1 / n);
        b.vel.add((heading - b.vel)..scale(0.8 * dt));
      }
      b.vel.add(sep..scale(260 * dt));
      // Steady pull so the flock keeps crossing instead of milling.
      b.vel.x += (ltr ? 1 : -1) * 18 * dt;
      final sp = b.vel.length;
      const minS = 40.0, maxS = 85.0;
      if (sp > maxS) b.vel.scale(maxS / sp);
      if (sp > 0 && sp < minS) b.vel.scale(minS / sp);
      b.pos.add(b.vel * dt);
      b.phase += dt * 6.0;
    }
    final gone = ltr
        ? boids.every((b) => b.pos.x > game.size.x + 80)
        : boids.every((b) => b.pos.x < -80);
    if (gone || life > 60) removeFromParent();
  }

  @override
  void render(Canvas canvas) {
    final dark = game.model.darkSky;
    final paint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.8
      ..strokeCap = StrokeCap.round
      ..color = (dark ? Colors.white : const Color(0xFF1B2A4A))
          .withOpacity(dark ? 0.20 : 0.38);
    for (final b in boids) {
      final flap = math.sin(b.phase) * 3.2;
      final p = b.pos;
      final bird = Path()
        ..moveTo(p.x - 7, p.y)
        ..quadraticBezierTo(p.x - 3.5, p.y - 5 - flap, p.x, p.y)
        ..quadraticBezierTo(p.x + 3.5, p.y - 5 - flap, p.x + 7, p.y);
      canvas.drawPath(bird, paint);
    }
  }
}

class FireworkRocket extends Component with HasGameReference<SkyLifeGame> {
  final _rnd = math.Random();
  late final Vector2 pos;
  late final double targetY;
  late final Color color;
  double vy = 0;

  static const _palette = [
    Color(0xFFFFC46B),
    Color(0xFFFF7A9E),
    Color(0xFF7BE0A0),
    Color(0xFF8FB8FF),
    Color(0xFFFFF0A0),
  ];

  @override
  void onLoad() {
    final s = game.size;
    // Launch in the open-sky corridors at the screen edges — the center
    // is covered by the phone frame and the side cards sit mid-height,
    // so rockets rise from the outer edges and burst high above them.
    final left = _rnd.nextBool();
    final x = left
        ? s.x * (0.04 + _rnd.nextDouble() * 0.14)
        : s.x * (0.82 + _rnd.nextDouble() * 0.14);
    pos = Vector2(x, s.y * 0.92);
    targetY = s.y * (0.06 + _rnd.nextDouble() * 0.16);
    vy = -s.y * 0.60;
    color = _palette[_rnd.nextInt(_palette.length)];
  }

  @override
  void update(double dt) {
    pos.y += vy * dt;
    vy *= math.pow(0.6, dt).toDouble();
    if (pos.y <= targetY || vy > -30) {
      game.add(FireworkBurst(pos.clone(), color));
      removeFromParent();
    }
  }

  @override
  void render(Canvas canvas) {
    canvas.drawLine(
        pos.toOffset(),
        Offset(pos.x, pos.y + 10),
        Paint()
          ..strokeWidth = 1.2
          ..color = color.withOpacity(0.5));
    canvas.drawCircle(pos.toOffset(), 1.6,
        Paint()..color = Colors.white.withOpacity(0.85));
  }
}

class _Spark {
  _Spark(this.pos, this.vel);
  final Vector2 pos, vel;
}

class FireworkBurst extends Component {
  FireworkBurst(this.center, this.color);
  final Vector2 center;
  final Color color;
  final _rnd = math.Random();
  late final List<_Spark> sparks;
  double life = 0;
  static const dur = 1.9;

  @override
  void onLoad() {
    sparks = List.generate(46, (_) {
      final a = _rnd.nextDouble() * math.pi * 2;
      final sp = 45 + _rnd.nextDouble() * 95;
      return _Spark(center.clone(),
          Vector2(math.cos(a), math.sin(a))..scale(sp));
    });
  }

  @override
  void update(double dt) {
    life += dt;
    for (final s in sparks) {
      s.vel.y += 60 * dt; // gravity
      s.vel.scale(math.pow(0.35, dt).toDouble()); // air drag
      s.pos.add(s.vel * dt);
    }
    if (life >= dur) removeFromParent();
  }

  @override
  void render(Canvas canvas) {
    final fade = (1 - life / dur).clamp(0.0, 1.0);
    final glow = Paint()
      ..color = color.withOpacity(0.25 * fade)
      ..blendMode = BlendMode.plus;
    final core = Paint()
      ..color = Color.lerp(color, Colors.white, 0.4)!.withOpacity(0.9 * fade);
    for (final s in sparks) {
      canvas.drawCircle(s.pos.toOffset(), 3.4, glow);
      canvas.drawCircle(s.pos.toOffset(), 1.1, core);
    }
  }
}
