import 'package:flutter/material.dart';

/// One-shot sky events triggered by other widgets (the Rive cloud tap, taps
/// on empty sky). The ambient painter reads and prunes these every frame.
/// `now` mirrors the ambient ticker's clock so events live in the same
/// timebase as the painter; it is updated by AmbientBackground each tick.
class SkyEvents {
  SkyEvents._();
  static final SkyEvents instance = SkyEvents._();

  double now = 0;

  final List<CloudRainBurst> rainBursts = [];
  final List<TapStar> tapStars = [];
  final List<SeaRipple> ripples = [];

  /// Boats bob harder for a few seconds after the sea is tapped.
  double boatExciteUntil = -1e9;

  /// Fireworks show (Flame layer) runs while now < fireworksUntil; set by
  /// festival nights automatically or the terminal `fireworks` command.
  double fireworksUntil = -1e9;

  /// The Bat-Signal stays lit (and Batman out, whatever the hour) while
  /// now < batSignalUntil; set by the terminal `batsignal` command.
  double batSignalUntil = -1e9;

  void addCloudRain(double x, double y) {
    rainBursts.add(CloudRainBurst(x: x, y: y, startT: now));
    if (rainBursts.length > 4) rainBursts.removeAt(0);
  }

  void addTapStar(Offset origin) {
    tapStars.add(
        TapStar(origin: origin, startT: now, seed: (now * 997).toInt()));
    if (tapStars.length > 6) tapStars.removeAt(0);
  }

  void addSeaRipple(Offset origin) {
    ripples.add(SeaRipple(origin: origin, startT: now));
    if (ripples.length > 5) ripples.removeAt(0);
    boatExciteUntil = now + 6;
  }
}

class CloudRainBurst {
  CloudRainBurst({required this.x, required this.y, required this.startT});
  final double x, y, startT;
}

class TapStar {
  TapStar({required this.origin, required this.startT, required this.seed});
  final Offset origin;
  final double startT;
  final int seed;
}

class SeaRipple {
  SeaRipple({required this.origin, required this.startT});
  final Offset origin;
  final double startT;
}
