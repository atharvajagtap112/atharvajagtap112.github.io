import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';
import 'package:portfolio/Models/colors_model.dart';
import 'package:portfolio/Services/sky_weather_service.dart';
import 'package:portfolio/widgets/background/sky_events.dart';

/// Full-screen ambient scenery painted behind the app.
///
/// Always on:
///  - the theme gradient with its angle drifting imperceptibly ("living sky")
///  - two parallax banks of soft clouds, tinted toward the theme accent
///  - a theme-tinted Bombay horizon in three value layers (far bank
///    lightest, main skyline, a dark chawl carpet nearest): the
///    Bandra-Worli Sea Link over the water on the left, World One rising
///    off the Worli shore with the warning beacon, a plain centre behind
///    the phone, then Antilia, the Imperial twins, Rajabai clock tower and
///    the Taj dome beside the Gateway of India on the waterfront. Towers
///    get stepped setbacks, lit crowns, tanks and aviation lights; a mill
///    chimney smokes over Parel; a local train rattles along the shore
///  - bird flocks (boid dynamics, drawn by the Flame SkyLifeLayer above)
///  - slow floating light motes and a ground mist band
///
/// Night palettes (darkSky):
///  - sodium sky glow over the dense wards, windows glowing on one by one
///    (warm flats, cool office floors, the odd blue TV), the clock face,
///    the Sea Link's lamps doubled in the sea, and Marine Drive's Queen's
///    Necklace glimmering along the shore
///  - moon showing today's REAL lunar phase, positioned by the local clock
///  - twinkling stars, aurora ribbons, a lone shooting star every ~47s,
///    a meteor shower every ~4.5 min, a blinking satellite pass, and an
///    "AJ" constellation that fades in every ~3 min
///  - after 21:00 local, Batman keeps watch from Rajabai's spire, glides
///    out over the harbour now and then, and every ~5 min the Bat-Signal
///    climbs from the Taj roof onto the clouds (terminal: `batsignal`)
///
/// Day palettes:
///  - sun glow that follows the visitor's local time (low at dawn/dusk,
///    high at noon, warm-tinted near the horizon)
///  - an occasional airplane with contrail and a drifting hot air balloon
///
/// Weather (fetched once, silently skipped on failure): real overcast adds
/// clouds, real rain/snow falls softly, fog thickens the mist, and a clear
/// night brightens the stars.
///
/// City life (keyed to the visitor's real clock and calendar):
///  - Sea Link traffic thickens at rush hour and thins after 1am
///  - every other airplane is on a landing approach, descending with its
///    beacon blinking; pigeons burst off a rooftop by day; a tower crane
///    slews over an unfinished tower; a distant ship crosses beyond the
///    bridge
///  - national days floodlight the Sea Link in tricolor; monsoon months
///    (Jun-Sep) fall back to drizzle and heavy cloud when the weather API
///    is unreachable; a real thunderstorm brings lightning; golden hour
///    warms the sky around sunrise/sunset; Sewri flamingos cross at dawn
///
/// Interactions (tap-triggered only, never cursor-reactive):
///  - tapping the Rive rain cloud makes rain actually fall beneath it
///  - tapping the sea sends ripple rings out and sets the boats bobbing
///  - tapping empty sky launches a shooting star from that point
///
/// All motion is slow, seeded (stable across rebuilds) and drawn in one
/// CustomPainter pass driven by a single Ticker behind a RepaintBoundary.
class AmbientBackground extends StatefulWidget {
  const AmbientBackground({super.key, required this.colorModel});
  final ColorModel colorModel;

  @override
  State<AmbientBackground> createState() => _AmbientBackgroundState();
}

class _AmbientBackgroundState extends State<AmbientBackground>
    with SingleTickerProviderStateMixin {
  late final Ticker _ticker;
  final ValueNotifier<double> _seconds = ValueNotifier(0);
  double _lastTick = -1;
  SkyWeather? _weather;

  @override
  void initState() {
    super.initState();
    _ticker = createTicker((elapsed) {
      final t = elapsed.inMicroseconds / 1e6;
      // Ambient motion is minute-scale; capping repaints at ~30fps halves
      // the paint cost with no visible difference.
      if (t - _lastTick < 1 / 30) return;
      _lastTick = t;
      SkyEvents.instance.now = t;
      _seconds.value = t;
    })..start();
    SkyWeatherService.fetch().then((w) {
      if (mounted && w != null) setState(() => _weather = w);
    });
  }

  @override
  void dispose() {
    _ticker.dispose();
    _seconds.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return RepaintBoundary(
      child: LayoutBuilder(builder: (context, cons) {
        return GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTapDown: (d) {
            final s = cons.biggest;
            final p = d.localPosition;
            // The open sea sits left of the Worli shore, below the deck.
            if (p.dy > s.height * 0.93 && p.dx < s.width * 0.28) {
              SkyEvents.instance.addSeaRipple(p);
            } else {
              SkyEvents.instance.addTapStar(p);
            }
          },
          child: CustomPaint(
            size: Size.infinite,
            willChange: true,
            painter: _AmbientPainter(
              time: _seconds,
              model: widget.colorModel,
              weather: _weather,
            ),
          ),
        );
      }),
    );
  }
}

// ---------------------------------------------------------------------------
// Seeded element specs — built once, reused every frame so nothing "jumps"
// when the widget rebuilds (e.g. on theme change).
// ---------------------------------------------------------------------------

class _StarSpec {
  const _StarSpec(this.x, this.y, this.r, this.phase, this.speed, this.sparkle);
  final double x, y, r, phase, speed;
  final bool sparkle;
}

final List<_StarSpec> _stars = () {
  final rnd = math.Random(7);
  return List.generate(60, (i) {
    return _StarSpec(
      rnd.nextDouble(),
      rnd.nextDouble() * 0.75,
      0.6 + rnd.nextDouble() * 0.9,
      rnd.nextDouble() * math.pi * 2,
      0.4 + rnd.nextDouble() * 0.9,
      i < 6,
    );
  });
}();

class _MoteSpec {
  const _MoteSpec(this.xFrac, this.wobble, this.wobbleFreq, this.rise, this.r,
      this.phase);
  final double xFrac, wobble, wobbleFreq, rise, r, phase;
}

final List<_MoteSpec> _motes = () {
  final rnd = math.Random(23);
  return List.generate(13, (i) {
    return _MoteSpec(
      rnd.nextDouble(),
      8 + rnd.nextDouble() * 18,
      0.10 + rnd.nextDouble() * 0.25,
      0.008 + rnd.nextDouble() * 0.010,
      1.2 + rnd.nextDouble() * 1.4,
      rnd.nextDouble(),
    );
  });
}();

class _CloudSpec {
  const _CloudSpec({
    required this.path,
    required this.width,
    required this.yFrac,
    required this.speed,
    required this.scale,
    required this.opacity,
    required this.offsetFrac,
    required this.far,
  });
  final Path path;
  final double width, yFrac, speed, scale, opacity, offsetFrac;
  final bool far;
}

final List<_CloudSpec> _cloudBanks = () {
  final rnd = math.Random(31);

  // A cloud is one Path of overlapping ovals over a rounded base; a single
  // fill of the whole path avoids opacity seams where the shapes overlap.
  Path makeCloud() {
    final path = Path();
    var x = 0.0;
    final bumps = 5 + rnd.nextInt(3);
    for (var i = 0; i < bumps; i++) {
      final r = 26 + rnd.nextDouble() * 30;
      path.addOval(Rect.fromCircle(center: Offset(x, -r * 0.45), radius: r));
      x += r * 1.15;
    }
    path.addRRect(RRect.fromRectAndRadius(
      Rect.fromLTRB(-24, -16, x + 24, 22),
      const Radius.circular(22),
    ));
    return path;
  }

  final specs = <_CloudSpec>[];
  // Far bank: small, faint, drifting right-to-left.
  for (var i = 0; i < 3; i++) {
    final p = makeCloud();
    specs.add(_CloudSpec(
      path: p,
      width: p.getBounds().width,
      yFrac: 0.10 + rnd.nextDouble() * 0.35,
      speed: -(2.5 + rnd.nextDouble() * 1.5),
      scale: 0.6 + rnd.nextDouble() * 0.2,
      opacity: 0.10 + rnd.nextDouble() * 0.04,
      offsetFrac: i / 3 + rnd.nextDouble() * 0.2,
      far: true,
    ));
  }
  // Near bank: larger, a touch bolder, drifting left-to-right.
  for (var i = 0; i < 2; i++) {
    final p = makeCloud();
    specs.add(_CloudSpec(
      path: p,
      width: p.getBounds().width,
      yFrac: 0.30 + rnd.nextDouble() * 0.45,
      speed: 5.0 + rnd.nextDouble() * 2.0,
      scale: 1.15 + rnd.nextDouble() * 0.35,
      opacity: 0.15 + rnd.nextDouble() * 0.05,
      offsetFrac: i / 2 + rnd.nextDouble() * 0.3,
      far: false,
    ));
  }
  return specs;
}();

class _BuildingSpec {
  const _BuildingSpec({
    required this.xFrac,
    required this.wFrac,
    required this.hFrac,
    required this.cols,
    required this.rows,
    required this.seed,
    this.cap = false,
    this.tank = false,
    this.antenna = false,
    this.setback = false,
    this.crown = false,
    this.kind = 0,
  });
  final double xFrac, wFrac, hFrac;
  final int cols, rows, seed;
  /// 0 residential (balcony slabs), 1 glass office (curtain wall),
  /// 2 old concrete (monsoon-stained).
  final int kind;
  final bool cap; // rooftop lift room
  final bool tank; // rooftop water tank — a Bombay signature
  final bool antenna;
  final bool setback; // narrower upper tier, so the roofline steps
  final bool crown; // illuminated crown band, like the newer Parel towers

  /// Landmark cores carry fixed seeds 9001-9005; filler seeds are random.
  bool get isLandmark => seed >= 9001 && seed <= 9005;
}

/// Boxy residential towers filling the stretches between the landmarks.
/// Segment bounds are in unit x, chosen so nothing collides with a
/// monument; the landmark outlines themselves are added in _buildSkyline.
final List<_BuildingSpec> _skyline = () {
  final rnd = math.Random(67);
  // Segments avoid the landmark slots. The long centre run sits behind
  // the phone frame (see _kPhoneLeft/_kPhoneRight) — plain filler there.
  const segments = [
    [0.270, 0.298],
    [0.332, 0.628],
    [0.660, 0.684],
    [0.718, 0.740],
    [0.806, 0.820],
  ];
  final specs = <_BuildingSpec>[];
  _BuildingSpec make(double x, double w, double h) {
    return _BuildingSpec(
      xFrac: x,
      wFrac: w,
      hFrac: h,
      cols: (w / 0.009).floor().clamp(2, 4),
      rows: (h / 0.014).floor().clamp(2, 9),
      seed: rnd.nextInt(1 << 30),
      cap: rnd.nextDouble() < 0.30,
      tank: rnd.nextDouble() < 0.40,
      antenna: rnd.nextDouble() < 0.18,
      setback: rnd.nextDouble() < 0.35 && h > 0.08,
      crown: rnd.nextDouble() < 0.16 && h > 0.09,
      kind: () {
        final k = rnd.nextDouble();
        return k < 0.22 && h > 0.08 ? 1 : (k < 0.50 ? 2 : 0);
      }(),
    );
  }

  for (final seg in segments) {
    var x = seg[0];
    while (true) {
      final w = math.min(0.015 + rnd.nextDouble() * 0.022, seg[1] - x);
      if (w < 0.012) break;
      final h = 0.045 + rnd.nextDouble() * 0.085;
      specs.add(make(x, w, h));
      // A third of them get a low podium in front, like the newer towers
      // rising out of the old mill blocks around Lower Parel.
      if (rnd.nextDouble() < 0.33) {
        specs.add(
            make(x - 0.006, w + 0.012, 0.030 + rnd.nextDouble() * 0.014));
      }
      x += w + 0.004 + rnd.nextDouble() * 0.012;
    }
  }

  // Landmark cores: their fancy outlines are added in _buildSkyline, but
  // registering a plain core here gives them the same living windows.
  specs.addAll(const [
    // Antilia (right of the phone, under the glass cards: bold enough to
    // read through the blur)
    _BuildingSpec(
        xFrac: 0.690, wFrac: 0.024, hFrac: 0.165, cols: 3, rows: 11,
        seed: 9001),
    // World One-style supertall, on the Worli shore where the Sea Link
    // lands — as in the real skyline
    _BuildingSpec(
        xFrac: 0.300, wFrac: 0.022, hFrac: 0.200, cols: 3, rows: 13,
        seed: 9002),
    // Imperial twins
    _BuildingSpec(
        xFrac: 0.746, wFrac: 0.018, hFrac: 0.150, cols: 2, rows: 9,
        seed: 9003),
    _BuildingSpec(
        xFrac: 0.783, wFrac: 0.018, hFrac: 0.150, cols: 2, rows: 9,
        seed: 9004),
    // Taj Palace block
    _BuildingSpec(
        xFrac: 0.852, wFrac: 0.056, hFrac: 0.068, cols: 5, rows: 3,
        seed: 9005),
  ]);
  return specs;
}();

/// A fainter second bank of towers behind the main one, for depth. It
/// starts where the city does — the sea stays open behind the Sea Link.
/// Landmark silhouettes get clearance: both banks are semi-transparent, so
/// a far tower rising behind a monument shows through its outline and
/// reads as a collision rather than depth.
final List<_BuildingSpec> _farSkyline = () {
  const landmarks = [
    [0.298, 0.332], // World One
    [0.682, 0.722], // Antilia
    [0.740, 0.807], // Imperial twins
    [0.818, 0.850], // Rajabai
    [0.845, 0.915], // Taj block
    [0.923, 0.980], // Gateway of India
  ];
  final rnd = math.Random(101);
  final specs = <_BuildingSpec>[];
  var x = 0.27;
  while (x < 0.99) {
    final w = 0.018 + rnd.nextDouble() * 0.030;
    final clear = landmarks.every((z) => x + w <= z[0] || x >= z[1]);
    if (clear) {
      specs.add(_BuildingSpec(
        xFrac: x,
        wFrac: w,
        hFrac: 0.030 + rnd.nextDouble() * 0.055,
        cols: 0,
        rows: 0,
        seed: 0,
      ));
    }
    x += w + rnd.nextDouble() * 0.020;
  }
  return specs;
}();

/// Where the scene is actually visible on desktop. The device frame is
/// centred and nearly full-height, and the frosted side cards sit against
/// it. Measured against the iPhone 13 and OnePlus 8 Pro frames (the two
/// phones offered) on 1366x768 through 2560x1440:
///   0.00-0.19  clear
///   0.19-0.36  under the left cards (blurred, y 0.13-0.87 only)
///   0.36-0.64  behind the phone
///   0.64-0.81  under the right cards (blurred, y 0.13-0.87 only)
///   0.81-1.00  clear
/// Below y 0.87 only the phone band hides anything. Hero details (Batman,
/// the Bat-Signal, Rajabai, the Sea Link) live in the clear corners and the
/// bottom strip; the centre is deliberately cheap filler.
const double _kClearLeft = 0.19;
const double _kClearRight = 0.81;
const double _kPhoneLeft = 0.36;
const double _kPhoneRight = 0.64;
// Flip on to see the zones painted over the scene while laying things out.
const bool _kDebugZones = false;

/// The low, dense carpet of chawls and mid-rise blocks the towers punch
/// out of — nearest and darkest bank, drawn in front of the skyline. It
/// stops short of the Taj so the Colaba waterfront stays open.
final List<_BuildingSpec> _nearSkyline = () {
  final rnd = math.Random(211);
  final specs = <_BuildingSpec>[];
  var x = 0.286;
  while (x < 0.842) {
    final w = 0.007 + rnd.nextDouble() * 0.014;
    specs.add(_BuildingSpec(
      xFrac: x,
      wFrac: w,
      hFrac: 0.012 + rnd.nextDouble() * 0.026,
      cols: (w / 0.006).floor().clamp(1, 3),
      rows: 1 + rnd.nextInt(2),
      seed: rnd.nextInt(1 << 30),
      tank: rnd.nextDouble() < 0.25,
    ));
    x += w + rnd.nextDouble() * 0.006;
  }
  return specs;
}();

/// Main-skyline towers that are not behind the phone: where pigeons burst.
final List<_BuildingSpec> _visibleRoofs = _skyline
    .where((b) => b.xFrac + b.wFrac < _kPhoneLeft || b.xFrac > _kPhoneRight)
    .toList();

/// The bat emblem, 2 wide x ~0.8 tall, centred: used as the Bat-Signal's
/// shadow on the clouds and as Batman's gliding silhouette.
final Path _batEmblem = () {
  const right = [
    [0.00, -0.34], [0.07, -0.34], [0.11, -0.50], [0.18, -0.32],
    [0.36, -0.38], [0.62, -0.52], [0.86, -0.46], [1.00, -0.28],
    [0.90, -0.04], [0.74, 0.14], [0.58, 0.02], [0.42, 0.20],
    [0.24, 0.08], [0.10, 0.32], [0.00, 0.14],
  ];
  final pts = [for (final p in right) Offset(p[0], p[1])];
  for (final p in right.reversed.skip(1)) {
    pts.add(Offset(-p[0], p[1]));
  }
  return Path()..addPolygon(pts, true);
}();

/// Rooftop furniture rectangles for one tower (null where absent).
class _Furniture {
  Rect? cap, tank, antenna;
}

class _GlintSpec {
  const _GlintSpec(this.xFrac, this.yFrac, this.len, this.phase, this.speed);
  final double xFrac, yFrac, len, phase, speed;
}

/// Moon-glints on the sea under the Sea Link.
final List<_GlintSpec> _seaGlints = () {
  final rnd = math.Random(59);
  return List.generate(14, (_) {
    return _GlintSpec(
      0.015 + rnd.nextDouble() * 0.215, // open sea only, short of Worli
      0.960 + rnd.nextDouble() * 0.034,
      5 + rnd.nextDouble() * 9,
      rnd.nextDouble() * math.pi * 2,
      0.25 + rnd.nextDouble() * 0.50,
    );
  });
}();

class _DropSpec {
  const _DropSpec(this.xFrac, this.phase, this.speed, this.len, this.op);
  final double xFrac, phase, speed, len, op;
}

final List<_DropSpec> _rainDrops = () {
  final rnd = math.Random(41);
  return List.generate(45, (_) {
    return _DropSpec(
      rnd.nextDouble(),
      rnd.nextDouble(),
      200 + rnd.nextDouble() * 120,
      13 + rnd.nextDouble() * 9,
      0.07 + rnd.nextDouble() * 0.08,
    );
  });
}();

class _FlakeSpec {
  const _FlakeSpec(this.xFrac, this.phase, this.speed, this.sway,
      this.swayFreq, this.r, this.op);
  final double xFrac, phase, speed, sway, swayFreq, r, op;
}

final List<_FlakeSpec> _snowFlakes = () {
  final rnd = math.Random(53);
  return List.generate(55, (_) {
    return _FlakeSpec(
      rnd.nextDouble(),
      rnd.nextDouble(),
      22 + rnd.nextDouble() * 26,
      6 + rnd.nextDouble() * 14,
      0.3 + rnd.nextDouble() * 0.5,
      1.0 + rnd.nextDouble() * 1.5,
      0.30 + rnd.nextDouble() * 0.30,
    );
  });
}();

/// Line segments of a stylized "A J", in a 1.8 x 1 box.
const List<List<Offset>> _ajSegments = [
  // A
  [Offset(0.00, 1.00), Offset(0.35, 0.00)],
  [Offset(0.35, 0.00), Offset(0.70, 1.00)],
  [Offset(0.17, 0.52), Offset(0.53, 0.52)],
  // J
  [Offset(1.10, 0.00), Offset(1.80, 0.00)],
  [Offset(1.45, 0.00), Offset(1.45, 0.72)],
  [Offset(1.45, 0.72), Offset(1.33, 0.96)],
  [Offset(1.33, 0.96), Offset(1.10, 0.86)],
];

/// Today's lunar phase, 0 = new, 0.5 = full (based on the 2000-01-06 new
/// moon and the mean synodic month).
double _moonPhase(DateTime now) {
  final epoch = DateTime.utc(2000, 1, 6, 18, 14);
  final days = now.toUtc().difference(epoch).inMinutes / 1440.0;
  const synodic = 29.530588853;
  return (days / synodic) % 1.0;
}

// ---------------------------------------------------------------------------
// Painter
// ---------------------------------------------------------------------------

class _AmbientPainter extends CustomPainter {
  _AmbientPainter({required this.time, required this.model, this.weather})
      : super(repaint: time);

  final ValueNotifier<double> time;
  final ColorModel model;
  final SkyWeather? weather;

  // Shader construction is the most expensive per-frame work here, and every
  // gradient evolves on multi-second cycles — so shaders are rebuilt at most
  // once or twice a second and reused in between. The painter instance
  // persists across frames (repaint is listenable-driven) and is replaced on
  // theme/weather change, which naturally invalidates the cache.
  final Map<String, _CachedShader> _shaderCache = {};

  // Moon lit-side path, rebuilt every 10s (changes only with clock/date).
  Path? _litPath;
  int _litBucket = -1;
  Size? _litSize;

  // Horizon geometry is static per canvas size — built once and reused.
  Path? _farPath;
  Path? _skylinePath;
  Path? _nearPath;
  // Landmark geometry, kept apart so each can be painted in its own
  // material and shaded as a volume.
  Path? _rajabaiPath, _antiliaPath, _supertallPath, _tajPath, _gatePath;
  final List<Path> _twinPaths = [];
  Path? _cablePath;
  final List<Offset> _pylonTips = [];
  Offset _clockPos = Offset.zero;
  double _clockR = 0;
  Offset _beaconPos = Offset.zero;
  Offset _perchPos = Offset.zero; // Rajabai's spire tip — Batman's perch
  Offset _projectorPos = Offset.zero; // Taj roof — the Bat-Signal lamp
  Size? _horizonSize;

  Shader _cachedShader(
      String key, int bucket, Size size, Shader Function() build) {
    final hit = _shaderCache[key];
    if (hit != null && hit.bucket == bucket && hit.size == size) {
      return hit.shader;
    }
    final s = build();
    _shaderCache[key] = _CachedShader(bucket, size, s);
    return s;
  }

  /// Peak monsoon in Bombay: when the weather API is unreachable during
  /// Jun-Sep, assume the drizzle instead of a clear sky.
  bool get _monsoonFallback {
    final m = DateTime.now().month;
    return weather == null && m >= 6 && m <= 9;
  }

  @override
  void paint(Canvas canvas, Size size) {
    final t = time.value;
    final now = DateTime.now();
    _paintGradient(canvas, Offset.zero & size, t);
    if (model.darkSky) {
      _paintAurora(canvas, size, t);
      _paintStars(canvas, size, t);
      _paintConstellation(canvas, size, t);
      _paintShootingStar(canvas, size, t);
      _paintMeteorShower(canvas, size, t);
      _paintSatellite(canvas, size, t);
      _paintMoon(canvas, size, t, now);
    } else {
      _paintSun(canvas, size, t, now);
      _paintGoldenHour(canvas, size, now);
      _paintAirplane(canvas, size, t);
      _paintBalloon(canvas, size, t);
    }
    _paintClouds(canvas, size, t);
    _paintHorizon(canvas, size, t);
    _paintFlamingos(canvas, size, t, now);
    _paintPigeons(canvas, size, t);
    if ((weather?.raining ?? false) || _monsoonFallback) {
      _paintWeatherRain(canvas, size, t, light: weather == null);
    }
    if (weather?.snowing ?? false) _paintWeatherSnow(canvas, size, t);
    if (weather?.stormy ?? false) _paintLightning(canvas, size, t);
    _paintCloudRainBursts(canvas, size, t);
    _paintTapStars(canvas, size, t);
    _paintRipples(canvas, size, t);
    _paintMist(canvas, size, t);
    _paintMotes(canvas, size, t);
    if (_kDebugZones) _paintDebugZones(canvas, size);
  }

  // ------------------------------------------------------------------ sky

  void _paintGradient(Canvas canvas, Rect rect, double t) {
    // The drift is minute-scale, so the shader only needs rebuilding once
    // per second — quantize t inside the builder to match the cache bucket.
    final shader = _cachedShader('bg', t.floor(), rect.size, () {
      Gradient gradient = model.gradient;
      final g = model.gradient;
      if (g is LinearGradient && g.begin is Alignment && g.end is Alignment) {
        final b = g.begin as Alignment;
        final e = g.end as Alignment;
        final tq = t.floorToDouble();
        // Two incommensurate periods (~2-3 min) so the drift never loops.
        final dx = 0.10 * math.sin(tq * 2 * math.pi / 137);
        final dy = 0.10 * math.cos(tq * 2 * math.pi / 181);
        gradient = LinearGradient(
          begin: Alignment(b.x + dx, b.y + dy),
          end: Alignment(e.x - dx, e.y - dy),
          colors: g.colors,
          stops: g.stops,
        );
      }
      return gradient.createShader(rect);
    });
    canvas.drawRect(rect, Paint()..shader = shader);
  }

  void _paintSun(Canvas canvas, Size size, double t, DateTime now) {
    // The sun follows the visitor's clock: rises ~6:00, peaks at noon,
    // sets ~18:00; outside those hours it rests at the horizon position.
    final mins = now.hour * 60 + now.minute;
    final f = ((mins - 360) / 720.0).clamp(0.0, 1.0);
    final c = Offset(
      size.width * (0.10 + 0.80 * f),
      size.height * (0.42 - 0.30 * math.sin(math.pi * f)),
    );
    // Warm tint near the horizon, white at noon.
    final edge = (1 - math.sin(math.pi * f)).clamp(0.0, 1.0);
    final sunColor =
        Color.lerp(Colors.white, const Color(0xFFFFB36B), edge * 0.7)!;
    // Quantized pulse so the cached halo shader is reused between buckets;
    // the 2% radius drift is invisible at half-second granularity.
    final bucket = (t * 2).floor();
    final pulse = 1 + 0.02 * math.sin(bucket / 2 * 2 * math.pi / 11);
    final r = size.shortestSide * 0.30 * pulse;
    final halo = _cachedShader('sun', bucket, size, () {
      return RadialGradient(
        colors: [
          sunColor.withOpacity(0.45),
          sunColor.withOpacity(0.12),
          sunColor.withOpacity(0),
        ],
        stops: const [0, 0.35, 1],
      ).createShader(Rect.fromCircle(center: Offset.zero, radius: r));
    });
    canvas.save();
    canvas.translate(c.dx, c.dy);
    canvas.drawCircle(Offset.zero, r, Paint()..shader = halo);
    canvas.restore();
    canvas.drawCircle(c, size.shortestSide * 0.05,
        Paint()..color = sunColor.withOpacity(0.85));
  }

  /// A warm wash rising from the horizon around sunrise and sunset,
  /// strongest at the window centers (~6:25 and ~18:30 local).
  void _paintGoldenHour(Canvas canvas, Size size, DateTime now) {
    final mins = (now.hour * 60 + now.minute).toDouble();
    var s = 0.0;
    for (final c in const [385.0, 1110.0]) {
      final d = (mins - c).abs();
      if (d < 45) s = math.max(s, 1 - d / 45);
    }
    if (s == 0) return;
    final shader = _cachedShader('golden', mins.toInt(), size, () {
      return LinearGradient(
        begin: Alignment.topCenter,
        end: Alignment.bottomCenter,
        colors: [
          const Color(0xFFFF9E5E).withOpacity(0),
          const Color(0xFFFF9E5E).withOpacity(0.13 * s),
          const Color(0xFFFF7A4D).withOpacity(0.20 * s),
        ],
        stops: const [0.30, 0.80, 1],
      ).createShader(Offset.zero & size);
    });
    canvas.drawRect(Offset.zero & size, Paint()..shader = shader);
  }

  void _paintMoon(Canvas canvas, Size size, double t, DateTime now) {
    // Positioned by the local clock: rises ~18:00, sets ~6:00; parked
    // top-right when a night theme is viewed during the day.
    final mins = now.hour * 60 + now.minute;
    double f;
    if (mins >= 1080) {
      f = (mins - 1080) / 720.0;
    } else if (mins < 360) {
      f = (mins + 360) / 720.0;
    } else {
      f = -1;
    }
    final c = f < 0
        ? Offset(size.width * 0.82, size.height * 0.16)
        : Offset(
            size.width * (0.88 - 0.72 * f),
            size.height * (0.36 - 0.24 * math.sin(math.pi * f)),
          );
    final r = size.shortestSide * 0.035 + 6;

    // Real lunar phase; halo strength follows illumination.
    final phase = _moonPhase(now);
    final q = phase < 0.5 ? phase : 1 - phase; // 0 new .. 0.5 full
    final illumination = (1 - math.cos(2 * math.pi * phase)) / 2;

    // Quantized pulse so the cached halo shader is reused between buckets.
    final bucket = t.floor();
    final pulse = 1 + 0.015 * math.sin(bucket * 2 * math.pi / 13);
    final haloR = r * (2.5 + 2.0 * illumination) * pulse;
    final halo = _cachedShader('moonHalo', bucket, size, () {
      return RadialGradient(
        colors: [
          Colors.white.withOpacity(0.05 + 0.11 * illumination),
          Colors.white.withOpacity(0.02 + 0.03 * illumination),
          Colors.white.withOpacity(0),
        ],
        stops: const [0, 0.5, 1],
      ).createShader(Rect.fromCircle(center: Offset.zero, radius: haloR));
    });
    canvas.save();
    canvas.translate(c.dx, c.dy);
    canvas.drawCircle(Offset.zero, haloR, Paint()..shader = halo);
    canvas.restore();

    // Dark side: almost invisible — just enough that a crescent moon still
    // hints at the full circle, like the real night sky.
    canvas.drawCircle(
        c, r, Paint()..color = const Color(0xFFF4F6E8).withOpacity(0.05));

    // Lit side, shaded from a bright point toward the limb so it reads as a
    // sphere instead of a flat sticker.
    if (q > 0.02) {
      final waxing = phase < 0.5;
      final side = waxing ? 1.0 : -1.0;
      // Shape and shading only change with the clock (position) and the
      // date (phase) — rebuild them every 10s, not every frame.
      final litBucket = (t / 10).floor();
      if (_litPath == null || _litBucket != litBucket || _litSize != size) {
        _litPath = q >= 0.48
            ? (Path()..addOval(Rect.fromCircle(center: c, radius: r)))
            : _litMoonPath(c, r, phase);
        _litBucket = litBucket;
        _litSize = size;
      }
      final lit = _litPath!;
      final litShader = _cachedShader('moonLit', litBucket, size, () {
        return RadialGradient(
          center: Alignment(side * 0.45, -0.25),
          radius: 1.25,
          colors: [
            const Color(0xFFFFFDF2).withOpacity(0.95),
            const Color(0xFFE3E8D2).withOpacity(0.88),
            const Color(0xFFC9D0BA).withOpacity(0.80),
          ],
          stops: const [0, 0.6, 1],
        ).createShader(Rect.fromCircle(center: c, radius: r));
      });
      canvas.drawPath(lit, Paint()..shader = litShader);
      canvas.save();
      canvas.clipPath(lit);
      final crater = Paint()..color = Colors.black.withOpacity(0.07);
      canvas.drawCircle(c + Offset(-r * 0.30, -r * 0.15), r * 0.22, crater);
      canvas.drawCircle(c + Offset(r * 0.25, r * 0.30), r * 0.16, crater);
      canvas.drawCircle(c + Offset(r * 0.10, -r * 0.45), r * 0.11, crater);
      canvas.restore();
    }
  }

  /// Lit region of the moon: circle edge on the lit side plus the
  /// terminator ellipse, sampled as a polyline (robust across phases).
  Path _litMoonPath(Offset c, double r, double phase) {
    final waxing = phase < 0.5;
    final q = waxing ? phase : 1 - phase; // 0..0.5
    final side = waxing ? 1.0 : -1.0; // lit on the right when waxing
    final rx = math.cos(2 * math.pi * q) * r; // + crescent, - gibbous
    final path = Path();
    const n = 40;
    for (var i = 0; i <= n; i++) {
      final a = math.pi * i / n;
      final x = c.dx + side * r * math.sin(a);
      final y = c.dy - r * math.cos(a);
      i == 0 ? path.moveTo(x, y) : path.lineTo(x, y);
    }
    for (var i = n; i >= 0; i--) {
      final a = math.pi * i / n;
      final x = c.dx + side * rx * math.sin(a);
      final y = c.dy - r * math.cos(a);
      path.lineTo(x, y);
    }
    path.close();
    return path;
  }

  void _paintAurora(Canvas canvas, Size size, double t) {
    // Edgeless northern-lights glow: three large, very soft colour washes
    // drifting and breathing through the upper sky on multi-minute cycles.
    // No drawn shapes at all — nothing that can read as bars or bands.
    const colors = [Color(0xFF5EF2B8), Color(0xFF7B88FF), Color(0xFF54D9F5)];
    // Positions drift continuously (cheap math); the shaders breathe on
    // multi-minute cycles, so they're rebuilt from 1s-quantized time.
    final bucket = t.floor();
    final tq = bucket.toDouble();
    for (var j = 0; j < 3; j++) {
      final drift = math.sin(t * (0.020 + 0.006 * j) + j * 2.4);
      final cx = size.width * (0.25 + 0.25 * j) + drift * size.width * 0.10;
      final cy = size.height * (0.10 + 0.05 * j) +
          math.sin(t * 0.015 + j * 1.7) * size.height * 0.03;
      final rx = size.width * (0.28 + 0.05 * math.sin(tq * 0.011 + j));
      final shader = _cachedShader('aurora$j', bucket, size, () {
        final breathe = 0.75 + 0.25 * math.sin(tq * 0.03 + j * 2.1);
        final alpha = 0.09 * breathe;
        return RadialGradient(
          colors: [
            colors[j].withOpacity(alpha),
            colors[j].withOpacity(alpha * 0.35),
            colors[j].withOpacity(0),
          ],
          stops: const [0, 0.5, 1],
        ).createShader(Rect.fromCircle(center: Offset.zero, radius: rx));
      });
      canvas.save();
      canvas.translate(cx, cy);
      canvas.scale(1, 0.32); // flatten into a horizontal wash
      canvas.drawCircle(Offset.zero, rx, Paint()..shader = shader);
      canvas.restore();
    }
  }

  void _paintStars(Canvas canvas, Size size, double t) {
    final boost = (weather?.clearNight ?? false) ? 1.15 : 1.0;
    final paint = Paint();
    final sparklePaint = Paint()..strokeWidth = 0.8;
    for (final s in _stars) {
      final tw = 0.35 + 0.65 * (0.5 + 0.5 * math.sin(s.phase + t * s.speed));
      final o = Offset(s.x * size.width, s.y * size.height);
      paint.color =
          Colors.white.withOpacity((0.85 * tw * boost).clamp(0.0, 1.0));
      canvas.drawCircle(o, s.r, paint);
      if (s.sparkle && tw > 0.75) {
        sparklePaint.color = Colors.white.withOpacity(0.35 * tw);
        canvas.drawLine(
            o - Offset(s.r * 3, 0), o + Offset(s.r * 3, 0), sparklePaint);
        canvas.drawLine(
            o - Offset(0, s.r * 3), o + Offset(0, s.r * 3), sparklePaint);
      }
    }
  }

  void _paintConstellation(Canvas canvas, Size size, double t) {
    const period = 75.0, window = 12.0;
    final local = t % period;
    if (local >= window) return;
    final alpha = math.min(
        math.min(local / 2.5, (window - local) / 2.5), 1.0);
    final s = size.shortestSide * 0.15;
    final origin = Offset(size.width * 0.30, size.height * 0.12);
    final line = Paint()
      ..strokeWidth = 0.8
      ..color = Colors.white.withOpacity(0.28 * alpha);
    final dot = Paint()..color = Colors.white.withOpacity(0.85 * alpha);
    final glow = Paint()..color = Colors.white.withOpacity(0.15 * alpha);
    for (final seg in _ajSegments) {
      final a = origin + seg[0] * s;
      final b = origin + seg[1] * s;
      canvas.drawLine(a, b, line);
      for (final p in [a, b]) {
        canvas.drawCircle(p, 3.5, glow);
        canvas.drawCircle(p, 1.7, dot);
      }
    }
  }

  // -------------------------------------------------------------- streaks

  /// Shared streak renderer: a head dot with a three-segment fading tail.
  void _drawStreak(Canvas canvas, Offset head, Offset dir, double fade,
      {double segment = 30.0}) {
    final paint = Paint()
      ..strokeWidth = 2
      ..strokeCap = StrokeCap.round;
    for (var i = 0; i < 3; i++) {
      paint.color = Colors.white.withOpacity(0.85 * fade * (1 - i / 3));
      canvas.drawLine(
          head - dir * (segment * (i + 1)), head - dir * (segment * i), paint);
    }
    canvas.drawCircle(
        head, 1.8, Paint()..color = Colors.white.withOpacity(0.95 * fade));
  }

  void _paintShootingStar(Canvas canvas, Size size, double t) {
    const period = 19.0, dur = 1.4;
    final local = t % period;
    if (local >= dur) return;
    final rnd = math.Random((t ~/ period) * 6151 + 17);
    final p = local / dur;
    final start = Offset(
      size.width * (0.15 + rnd.nextDouble() * 0.55),
      size.height * (0.06 + rnd.nextDouble() * 0.25),
    );
    final angle = math.pi * (0.12 + rnd.nextDouble() * 0.10);
    final dirX = rnd.nextBool() ? 1.0 : -1.0;
    final dir = Offset(dirX * math.cos(angle), math.sin(angle));
    _drawStreak(canvas, start + dir * (260.0 * p), dir, math.sin(math.pi * p));
  }

  void _paintMeteorShower(Canvas canvas, Size size, double t) {
    // A radiant burst: three long streaks fanning outward from one point,
    // like a real shower — not parallel drops.
    const period = 90.0, window = 6.0, dur = 1.0;
    final local = t % period;
    if (local >= window) return;
    final rnd = math.Random((t ~/ period) * 3571 + 7);
    final radiant = Offset(
      size.width * (0.30 + rnd.nextDouble() * 0.4),
      size.height * (0.08 + rnd.nextDouble() * 0.15),
    );
    for (var i = 0; i < 3; i++) {
      // Same call order every frame -> deterministic per-meteor params.
      final delay = rnd.nextDouble() * (window - dur);
      // Fan across down-right (45°), down (90°), down-left (135°).
      final angle =
          math.pi * (0.25 + 0.25 * i) + (rnd.nextDouble() - 0.5) * 0.25;
      final offset = 20 + rnd.nextDouble() * 30;
      final mp = (local - delay) / dur;
      if (mp <= 0 || mp >= 1) continue;
      final dir = Offset(math.cos(angle), math.sin(angle));
      final start = radiant + dir * offset;
      _drawStreak(canvas, start + dir * (380.0 * mp), dir,
          math.sin(math.pi * mp),
          segment: 40);
    }
  }

  void _paintTapStars(Canvas canvas, Size size, double t) {
    const dur = 1.2;
    final events = SkyEvents.instance.tapStars;
    events.removeWhere((s) => t - s.startT > dur);
    for (final s in events) {
      final p = (t - s.startT) / dur;
      if (p < 0 || p > 1) continue;
      final rnd = math.Random(s.seed);
      final angle = math.pi * (0.10 + rnd.nextDouble() * 0.15);
      final dirX = rnd.nextBool() ? 1.0 : -1.0;
      final dir = Offset(dirX * math.cos(angle), math.sin(angle));
      _drawStreak(
          canvas, s.origin + dir * (200.0 * p), dir, math.sin(math.pi * p),
          segment: 24);
    }
  }

  // ------------------------------------------------------------- vehicles

  void _paintSatellite(Canvas canvas, Size size, double t) {
    const period = 70.0, crossing = 38.0;
    final local = t % period;
    if (local >= crossing) return;
    final rnd = math.Random((t ~/ period) * 4409 + 11);
    final y0 = size.height * (0.06 + rnd.nextDouble() * 0.10);
    final y1 = y0 + size.height * (0.06 + rnd.nextDouble() * 0.08);
    final ltr = rnd.nextBool();
    final frac = local / crossing;
    final x = ltr
        ? -20 + (size.width + 40) * frac
        : size.width + 20 - (size.width + 40) * frac;
    final pos = Offset(x, y0 + (y1 - y0) * frac);
    final blink =
        math.pow(0.5 + 0.5 * math.sin(t * 2 * math.pi / 1.9), 8).toDouble();
    canvas.drawCircle(pos, 3.2,
        Paint()..color = Colors.white.withOpacity(0.10 + 0.20 * blink));
    canvas.drawCircle(pos, 1.5,
        Paint()..color = Colors.white.withOpacity(0.55 + 0.40 * blink));
    final redBlink =
        math.pow(0.5 + 0.5 * math.sin(t * 2 * math.pi / 1.9 + math.pi), 8)
            .toDouble();
    canvas.drawCircle(pos + const Offset(3.5, 0), 1.0,
        Paint()..color = const Color(0xFFFF8A8A).withOpacity(0.6 * redBlink));
  }

  void _paintAirplane(Canvas canvas, Size size, double t) {
    const period = 55.0, crossing = 24.0;
    final local = t % period;
    if (local >= crossing) return;
    final rnd = math.Random((t ~/ period) * 5077 + 13);
    // Every other pass is a landing approach: gliding down toward the
    // airport off the right edge, beacon blinking, no contrail.
    final landing = (t ~/ period).isOdd;
    final y0 = size.height * (0.06 + rnd.nextDouble() * 0.10);
    final dir = landing ? 1.0 : (rnd.nextBool() ? 1.0 : -1.0);
    final speed = (size.width + 120) / crossing;
    final x = dir > 0 ? -60 + local * speed : size.width + 60 - local * speed;
    final y = landing
        ? y0 + size.height * 0.22 * (local / crossing)
        : y0;

    if (!landing) {
      // Contrail behind the plane.
      final trail = Paint()
        ..strokeWidth = 2.5
        ..strokeCap = StrokeCap.round;
      for (var i = 0; i < 6; i++) {
        trail.color = Colors.white.withOpacity(0.16 * (1 - i / 6));
        final x0 = x - dir * (18 + i * 22.0);
        canvas.drawLine(Offset(x0, y), Offset(x0 - dir * 18, y), trail);
      }
    }

    canvas.save();
    canvas.translate(x, y);
    canvas.scale(dir, 1);
    if (landing) {
      canvas.rotate(0.10);
      final blink =
          math.pow(0.5 + 0.5 * math.sin(t * 2 * math.pi / 1.1), 8).toDouble();
      canvas.drawCircle(const Offset(0, 3), 1.2,
          Paint()..color = const Color(0xFFFF6B6B).withOpacity(0.8 * blink));
    }
    final body = Paint()
      ..strokeCap = StrokeCap.round
      ..color = const Color(0xFF33415C).withOpacity(0.55);
    body.strokeWidth = 2.4;
    canvas.drawLine(const Offset(-9, 0), const Offset(9, 0), body);
    body.strokeWidth = 2.0;
    canvas.drawLine(const Offset(1, 0), const Offset(-5, 5), body);
    canvas.drawLine(const Offset(1, 0), const Offset(-5, -5), body);
    body.strokeWidth = 1.5;
    canvas.drawLine(const Offset(-8, 0), const Offset(-11, -3), body);
    canvas.restore();
  }

  void _paintBalloon(Canvas canvas, Size size, double t) {
    const period = 120.0, active = 70.0;
    final local = t % period;
    if (local >= active) return;
    final rnd = math.Random((t ~/ period) * 7207 + 5);
    final frac = local / active;
    final fade = math.min(math.min(local / 5, (active - local) / 5), 1.0);
    final startX = size.width * (0.10 + rnd.nextDouble() * 0.30);
    final x = startX + frac * size.width * 0.25 + math.sin(t * 0.3) * 12;
    final y = size.height * (0.95 - frac * 0.85);

    canvas.save();
    canvas.translate(x, y);
    final envelope = Paint()
      ..color = const Color(0xFFE0755E).withOpacity(0.55 * fade);
    canvas.drawCircle(const Offset(0, -20), 14, envelope);
    // Neck tapering to the basket.
    final neck = Path()
      ..moveTo(-9, -10)
      ..lineTo(-4, 3)
      ..lineTo(4, 3)
      ..lineTo(9, -10)
      ..close();
    canvas.drawPath(neck, envelope);
    // A vertical stripe for depth.
    canvas.drawOval(
      Rect.fromCenter(center: const Offset(0, -20), width: 9, height: 28),
      Paint()..color = Colors.white.withOpacity(0.14 * fade),
    );
    canvas.drawRect(
      Rect.fromLTWH(-4, 5, 8, 6),
      Paint()..color = const Color(0xFF6B4A32).withOpacity(0.60 * fade),
    );
    canvas.restore();
  }

  // ------------------------------------------------------------- weather

  void _paintClouds(Canvas canvas, Size size, double t) {
    final dim = model.darkSky ? 0.55 : 1.0;
    final cloudiness =
        weather?.cloudiness ?? (_monsoonFallback ? 0.75 : null);
    final opMul = cloudiness == null ? 1.0 : (0.7 + cloudiness * 0.9);
    final tint = Color.lerp(Colors.white, model.color, 0.22)!;
    void drawBank({required double shiftFrac, required bool farOnly}) {
      for (final c in _cloudBanks) {
        if (farOnly && !c.far) continue;
        final cw = c.width * c.scale;
        final span = size.width + cw;
        var x = ((c.offsetFrac + shiftFrac) * span + t * c.speed) % span;
        if (x < 0) x += span;
        x -= cw;
        canvas.save();
        canvas.translate(x, c.yFrac * size.height);
        canvas.scale(c.scale);
        final op = (c.opacity * dim * opMul * (farOnly ? 0.8 : 1.0))
            .clamp(0.0, 1.0);
        canvas.drawPath(c.path, Paint()..color = tint.withOpacity(op));
        canvas.restore();
      }
    }

    drawBank(shiftFrac: 0, farOnly: false);
    // Real overcast: a second, offset pass of the far bank fills the sky.
    if (cloudiness != null && cloudiness > 0.65) {
      drawBank(shiftFrac: 0.5, farOnly: true);
    }
  }

  // ------------------------------------------------------------- horizon

  void _paintHorizon(Canvas canvas, Size size, double t) {
    if (_horizonSize != size) {
      _farPath = _buildBank(_farSkyline, size);
      _skylinePath = _buildSkyline(size);
      _nearPath = _buildBank(_nearSkyline, size);
      _horizonSize = size;
    }
    // Three value layers, like a matte painting: the far bank closest to
    // the sky colour, the main skyline darker, the chawl carpet in front
    // darkest. Silhouettes lean toward the theme accent so every palette
    // recolors the whole horizon, not just the sky above it. No hills —
    // Bombay's sea horizon is flat.
    final dark = model.darkSky;
    final base = Color.lerp(
        const Color(0xFF0D1530), model.color, dark ? 0.18 : 0.40)!;
    _paintSkyGlow(canvas, size);
    canvas.drawPath(
        _farPath!, Paint()..color = base.withOpacity(dark ? 0.40 : 0.20));
    // The mill belongs to the far bank: same haze value, painted with it,
    // so stack and shed sit in the headland instead of on top of it.
    _paintChimney(canvas, size, t, base);
    _paintShip(canvas, size, t, base);
    canvas.drawPath(
        _skylinePath!, Paint()..color = base.withOpacity(dark ? 0.62 : 0.32));
    _paintBuildingRelief(canvas, size);
    _paintInkLine(canvas, _skylinePath!);
    _paintStreetWash(canvas, size);
    // The Sea Link's cable fans and parapet read best as strokes.
    canvas.drawPath(
        _cablePath!,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 0.9
          ..color = base.withOpacity(dark ? 0.45 : 0.22));
    _paintSeaLink(canvas, size, t, base);
    _paintCrane(canvas, size, t, base);

    _paintWindows(canvas, size, t, _skyline);
    if (dark) _paintCrowns(canvas, size, t);
    _paintTrain(canvas, size, t);

    // The carpet goes on last so tower bases vanish behind it instead of
    // all ending on one flat line.
    // A step darker than the towers, warmed by the street light, with the
    // same seam-and-roofline relief so it reads as houses, not a black band.
    canvas.drawPath(
        _nearPath!,
        Paint()
          ..color = Color.lerp(base, const Color(0xFF3A2838), 0.35)!
              .withOpacity(dark ? 0.72 : 0.40));
    _paintBuildingRelief(canvas, size, _nearSkyline);
    _paintInkLine(canvas, _nearPath!);
    _paintWindows(canvas, size, t, _nearSkyline, unlit: 0.55, scale: 0.7);

    if (dark) {
      _paintNecklace(canvas, size, t);
      // Rajabai's clock face, lit like the real one.
      canvas.drawCircle(_clockPos, _clockR * 2.2,
          Paint()..color = const Color(0xFFFFF2CC).withOpacity(0.12));
      canvas.drawCircle(_clockPos, _clockR,
          Paint()..color = const Color(0xFFFFF2CC).withOpacity(0.55));
    }

    _paintRoofBeacons(canvas, size, t);
    // Aircraft-warning beacon on the supertall's spire.
    final blink =
        math.pow(0.5 + 0.5 * math.sin(t * 2 * math.pi / 3.1), 6).toDouble();
    final beaconOp = dark ? 0.75 : 0.40;
    canvas.drawCircle(
        _beaconPos,
        5.5,
        Paint()
          ..color = const Color(0xFFFF6B6B).withOpacity(0.22 * blink * beaconOp));
    canvas.drawCircle(
        _beaconPos,
        1.6,
        Paint()
          ..color =
              const Color(0xFFFF8A8A).withOpacity(beaconOp * (0.3 + 0.7 * blink)));

    _paintBatman(canvas, size, t);
  }

  /// Bombay's night sky never goes black: sodium and LED street light
  /// bounces off the haze into a warm dome over the dense wards. A faint
  /// band along the whole horizon, plus two elliptical blooms over
  /// Worli-Parel and Fort-Colaba. By day the same haze is a pale smog line.
  void _paintSkyGlow(Canvas canvas, Size size) {
    final dark = model.darkSky;
    final warm = Color.lerp(const Color(0xFFFFA450), model.color, 0.25)!;
    final bandRect =
        Rect.fromLTWH(0, size.height * 0.70, size.width, size.height * 0.25);
    final band = _cachedShader('glowBand', 0, size, () {
      return LinearGradient(
        begin: Alignment.topCenter,
        end: Alignment.bottomCenter,
        colors: [warm.withOpacity(0), warm.withOpacity(dark ? 0.16 : 0.13)],
      ).createShader(bandRect);
    });
    canvas.drawRect(bandRect, Paint()..shader = band);
    if (!dark) return;
    final r = size.width * 0.20;
    final bloom = _cachedShader('glowBloom', 0, size, () {
      return RadialGradient(
        colors: [warm.withOpacity(0.20), warm.withOpacity(0)],
      ).createShader(Rect.fromCircle(center: Offset.zero, radius: r));
    });
    for (final xf in const [0.42, 0.76]) {
      canvas.save();
      canvas.translate(size.width * xf, size.height * 0.90);
      canvas.scale(1, 0.40);
      canvas.drawCircle(Offset.zero, r, Paint()..shader = bloom);
      canvas.restore();
    }
  }

  /// The anime line-art read: a hairline ink stroke round every silhouette.
  void _paintInkLine(Canvas canvas, Path p) {
    canvas.drawPath(
        p,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 0.7
          ..color = const Color(0xFF141A33)
              .withOpacity(model.darkSky ? 0.28 : 0.40));
  }

  /// Street light bouncing up the lower floors: a warm wash clipped to
  /// the skyline so towers fade into the glow instead of ending hard.
  void _paintStreetWash(Canvas canvas, Size size) {
    final dark = model.darkSky;
    final rect =
        Rect.fromLTWH(0, size.height * 0.88, size.width, size.height * 0.12);
    final shader = _cachedShader('street', 0, size, () {
      final c = dark ? const Color(0xFFFFB266) : const Color(0xFFFFF1DC);
      return LinearGradient(
        begin: Alignment.topCenter,
        end: Alignment.bottomCenter,
        colors: [c.withOpacity(0), c.withOpacity(dark ? 0.16 : 0.20)],
      ).createShader(rect);
    });
    canvas.save();
    canvas.clipPath(_skylinePath!);
    canvas.drawRect(rect, Paint()..shader = shader);
    canvas.restore();
  }

  /// Red aviation lights on every tall roof, each blinking to its own
  /// clock — a Bombay skyline at night is speckled with them.
  void _paintRoofBeacons(Canvas canvas, Size size, double t) {
    final op = model.darkSky ? 0.70 : 0.30;
    for (final b in _skyline) {
      if (b.hFrac < 0.115 || b.isLandmark) continue;
      final period = 2.4 + (b.seed % 17) * 0.1;
      final blink = math
          .pow(0.5 + 0.5 * math.sin(t * 2 * math.pi / period + b.seed % 7), 8)
          .toDouble();
      final p = Offset((b.xFrac + b.wFrac * 0.5) * size.width,
          _roofY(b, size) - 1.5);
      canvas.drawCircle(p, 3.5,
          Paint()..color = const Color(0xFFFF6B6B).withOpacity(0.18 * blink * op));
      canvas.drawCircle(
          p,
          1.1,
          Paint()
            ..color =
                const Color(0xFFFF8A8A).withOpacity(op * (0.25 + 0.75 * blink)));
    }
  }

  /// Top of a tower including its setback tier.
  double _roofY(_BuildingSpec b, Size size) =>
      size.height * (1 - b.hFrac) - (b.setback ? size.height * b.hFrac * 0.22 : 0);

  /// Illuminated crowns on a few towers: a band of the theme accent along
  /// the roof edge with a soft halo, breathing very slowly.
  void _paintCrowns(Canvas canvas, Size size, double t) {
    final c = Color.lerp(model.color, Colors.white, 0.45)!;
    for (final b in _skyline) {
      if (!b.crown) continue;
      final pulse = 0.85 + 0.15 * math.sin(t * 0.35 + b.seed % 11);
      final top = _roofY(b, size);
      final inset = b.setback ? b.wFrac * size.width * 0.22 : 0.0;
      final l = b.xFrac * size.width + inset;
      final r = (b.xFrac + b.wFrac) * size.width - inset;
      canvas.drawRect(Rect.fromLTRB(l - 2, top - 6, r + 2, top + 6),
          Paint()..color = c.withOpacity(0.10 * pulse));
      canvas.drawRect(Rect.fromLTRB(l, top, r, top + 2.2),
          Paint()..color = c.withOpacity(0.60 * pulse));
    }
  }

  /// An old Parel mill chimney on the Worli headland, its plume drifting
  /// off toward the sea: five seeded puffs that rise, swell and thin.
  void _paintChimney(Canvas canvas, Size size, double t, Color base) {
    final sw = size.width, sh = size.height;
    final dark = model.darkSky;
    final x = sw * 0.262;
    final top = sh * 0.862, bottom = sh * 0.935;
    // The mill shed the stack belongs to: a long sawtooth-roofed block on
    // the headland, so the chimney grows out of a building, not thin air.
    final shedL = sw * 0.240, shedR = sw * 0.292;
    final shedTop = sh * 0.922, shedBase = sh * 0.965;
    // The headland itself: the far bank only starts at x 0.27, so the mill
    // gets its own spit of land that runs into it, and the Sea Link
    // approach crosses over it as a viaduct instead of over open sea.
    final land = Paint()..color = base.withOpacity(dark ? 0.40 : 0.20);
    canvas.drawPath(
        Path()
          ..addPolygon([
            Offset(sw * 0.226, sh),
            Offset(sw * 0.232, sh * 0.960),
            Offset(sw * 0.246, sh * 0.956),
            Offset(sw * 0.300, sh * 0.955),
            Offset(sw * 0.300, sh),
          ], true),
        land);
    final shed = Path()..moveTo(shedL, shedBase);
    const teeth = 4;
    for (var i = 0; i < teeth; i++) {
      final a = shedL + (shedR - shedL) * i / teeth;
      final b = shedL + (shedR - shedL) * (i + 1) / teeth;
      shed
        ..lineTo(a, shedTop)
        ..lineTo(b - (b - a) * 0.35, shedTop)
        ..lineTo(b, shedTop + (shedBase - shedTop) * 0.35);
    }
    shed
      ..lineTo(shedR, shedBase)
      ..close();
    canvas.drawPath(shed, Paint()..color = base.withOpacity(dark ? 0.40 : 0.20));
    // Lit north-light panes of the sawtooth by day, a dim glow at night.
    final pane = Paint()
      ..color = (dark ? const Color(0xFFFFC98A) : Colors.white)
          .withOpacity(dark ? 0.16 : 0.22);
    for (var i = 0; i < teeth; i++) {
      final a = shedL + (shedR - shedL) * i / teeth;
      final b = shedL + (shedR - shedL) * (i + 1) / teeth;
      canvas.drawPath(
          Path()
            ..addPolygon([
              Offset(b - (b - a) * 0.35, shedTop),
              Offset(b, shedTop + (shedBase - shedTop) * 0.35),
              Offset(b, shedTop + (shedBase - shedTop) * 0.55),
              Offset(b - (b - a) * 0.30, shedTop + (shedBase - shedTop) * 0.2),
            ], true),
          pane);
    }
    // Plinth at the foot of the stack and bands up the brickwork.
    canvas.drawRect(Rect.fromLTRB(x - 4.2, bottom - 6, x + 4.2, bottom),
        Paint()..color = base.withOpacity(dark ? 0.46 : 0.24));
    canvas.drawPath(
        Path()
          ..addPolygon([
            Offset(x - 2.6, bottom),
            Offset(x + 2.6, bottom),
            Offset(x + 1.6, top),
            Offset(x - 1.6, top),
          ], true),
        Paint()..color = base.withOpacity(dark ? 0.40 : 0.20));
    canvas.drawRect(Rect.fromLTWH(x - 2.2, top, 4.4, 3),
        Paint()..color = base.withOpacity(dark ? 0.46 : 0.24));
    final band = Paint()
      ..color = Colors.black.withOpacity(dark ? 0.10 : 0.06)
      ..strokeWidth = 1;
    for (var i = 1; i <= 3; i++) {
      final y = top + (bottom - top) * i / 4;
      canvas.drawLine(Offset(x - 2.3, y), Offset(x + 2.3, y), band);
    }
    // Shaded right half so the stack reads as a cylinder.
    canvas.drawPath(
        Path()
          ..addPolygon([
            Offset(x + 0.4, bottom),
            Offset(x + 2.6, bottom),
            Offset(x + 1.6, top),
            Offset(x + 0.3, top),
          ], true),
        Paint()..color = Colors.black.withOpacity(dark ? 0.12 : 0.08));
    final smoke = Color.lerp(Colors.white, model.color, 0.25)!;
    final paint = Paint();
    for (var i = 0; i < 5; i++) {
      final p = (t * 0.07 + i / 5) % 1.0;
      final o = Offset(
        x - p * sw * 0.030 + math.sin(t * 0.4 + i * 1.9) * 2.5,
        top - 3 - p * sh * 0.055,
      );
      paint.color = smoke.withOpacity((1 - p) * p * 4 * (dark ? 0.07 : 0.11));
      canvas.drawCircle(o, 2.0 + p * 8.0, paint);
    }
  }

  /// A Western-line local rattling along the shore every ~70s, flickering
  /// through the gaps in the chawls: nine coaches, lit amber at night, the
  /// purple-and-white livery by day.
  void _paintTrain(Canvas canvas, Size size, double t) {
    const period = 72.0, crossing = 13.0;
    final dark = model.darkSky;
    // Runs at street level behind the chawl carpet, so it is only ever
    // glimpsed between the houses — no track line needed.
    final y = size.height * 0.990;
    final local = t % period;
    if (local >= crossing) return;
    final ltr = (t ~/ period).isEven;
    final f = local / crossing;
    const coachW = 13.0, gap = 2.0, n = 9;
    const trainLen = n * (coachW + gap);
    final run = size.width * 0.72 + trainLen;
    final x0 = ltr
        ? size.width * 0.27 - trainLen + f * run
        : size.width * 0.99 - f * run;
    canvas.save();
    // Only where the chawl carpet stands in front of it: it is glimpsed
    // between houses, never seen arriving in the open or on the sea.
    canvas.clipRect(
        Rect.fromLTRB(size.width * 0.30, 0, size.width * 0.842, size.height));
    final body = Paint()
      ..color = (dark ? Colors.black : const Color(0xFF4B2E83)).withOpacity(0.55);
    final win = Paint()..color = const Color(0xFFFFD98A).withOpacity(0.75);
    final stripe = Paint()..color = Colors.white.withOpacity(0.50);
    for (var i = 0; i < n; i++) {
      final cx = x0 + i * (coachW + gap);
      canvas.drawRRect(
          RRect.fromRectAndRadius(
              Rect.fromLTWH(cx, y - 4, coachW, 4), const Radius.circular(1)),
          body);
      if (dark) {
        for (var k = 0; k < 3; k++) {
          canvas.drawRect(Rect.fromLTWH(cx + 2 + k * 3.6, y - 3, 2, 1.6), win);
        }
      } else {
        canvas.drawRect(Rect.fromLTWH(cx, y - 2.6, coachW, 1.0), stripe);
      }
    }
    if (dark) {
      final head = ltr ? x0 + trainLen - gap : x0;
      canvas.drawCircle(
          Offset(head, y - 2), 2.2, Paint()..color = Colors.white.withOpacity(0.5));
    }
    canvas.restore();
  }

  // -------------------------------------------------------------- batman

  /// Batman is out after 21:00 local on night palettes, or for 30s after
  /// the terminal lights the Bat-Signal.
  bool _batmanOut(double t) {
    if (!model.darkSky) return false;
    final h = DateTime.now().hour;
    return h >= 21 || h < 5 || SkyEvents.instance.batSignalUntil > t;
  }

  /// Bat-Signal envelope 0..1: a 26s showing every 5 min, or the
  /// terminal's 30s, both easing in and out over 3s.
  double _signalEnv(double t) {
    double env(double local, double window) => local < 0 || local >= window
        ? 0
        : math.min(math.min(local / 3, (window - local) / 3), 1.0);
    final forced = env(t - (SkyEvents.instance.batSignalUntil - 30), 30);
    final scheduled = env(t % 300 - 200, 26);
    return math.max(forced, scheduled);
  }

  /// Standing on the spire, cape spread by the sea wind: the poster
  /// silhouette, which is what reads at this size. Unit box with the feet
  /// at the origin, one unit tall; the cape hem points breathe.
  List<Offset> _batmanPerched(double t) {
    final w1 = math.sin(t * 1.1) * 0.05;
    final w2 = math.sin(t * 1.4 + 1) * 0.06;
    final w3 = math.sin(t * 0.9 + 2) * 0.06;
    final w4 = math.sin(t * 1.2 + 3) * 0.05;
    return [
      const Offset(-0.09, -1.00), // left ear
      const Offset(-0.04, -0.90),
      const Offset(0.04, -0.90),
      const Offset(0.09, -1.00), // right ear
      const Offset(0.11, -0.86),
      const Offset(0.08, -0.78), // neck
      const Offset(0.32, -0.74), // right shoulder
      const Offset(0.40, -0.60),
      Offset(0.56, -0.36 + w1),
      Offset(0.74, -0.04 + w2), // right cape tip
      const Offset(0.52, -0.10),
      const Offset(0.36, -0.16),
      const Offset(0.22, -0.04),
      const Offset(0.16, 0.00), // right foot
      const Offset(0.06, 0.00),
      const Offset(0.06, -0.22), // between the legs
      const Offset(-0.06, -0.22),
      const Offset(-0.06, 0.00),
      const Offset(-0.16, 0.00), // left foot
      const Offset(-0.22, -0.04),
      const Offset(-0.36, -0.16),
      const Offset(-0.52, -0.10),
      Offset(-0.74, -0.04 + w3), // left cape tip
      Offset(-0.56, -0.36 + w4),
      const Offset(-0.40, -0.60),
      const Offset(-0.32, -0.74), // left shoulder
      const Offset(-0.08, -0.78),
      const Offset(-0.11, -0.86),
    ];
  }

  void _paintBatman(Canvas canvas, Size size, double t) {
    if (!_batmanOut(t)) return;
    _paintBatSignal(canvas, size, t, _signalEnv(t));
    final ink = Paint()..color = const Color(0xFF05070F);
    final s = math.max(size.height * 0.048, 34.0);
    // Every ~170s he drops off the spire and swings out over the harbour,
    // then is back on the perch 20s later.
    const period = 170.0, glide = 8.0, away = 26.0;
    final local = t % period;
    if (local < glide) {
      final f = local / glide;
      final p = Offset(
        _perchPos.dx + f * size.width * 0.20,
        _perchPos.dy - math.sin(f * math.pi) * size.height * 0.22 -
            f * size.height * 0.06,
      );
      final flap = 0.85 + 0.15 * math.sin(t * 4);
      ink.color = ink.color.withOpacity(math.min((1 - f) / 0.15, 1.0) * 0.96);
      canvas.save();
      canvas.translate(p.dx, p.dy);
      canvas.scale(s * 0.42, s * 0.42 * flap);
      canvas.drawPath(_batEmblem, ink);
      canvas.restore();
      return;
    }
    final op = local < away ? 0.0 : math.min((local - away) / 2, 1.0);
    if (op == 0) return;
    ink.color = ink.color.withOpacity(0.96 * op);
    final figure = Path()..addPolygon(_batmanPerched(t), true);
    canvas.save();
    canvas.translate(_perchPos.dx, _perchPos.dy + s * 0.04);
    canvas.scale(s, s);
    canvas.drawPath(figure, ink);
    // Moon-and-sodium rim light, so the black shape separates from the
    // tower and sky behind it.
    canvas.drawPath(
        figure,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 1.1 / s
          ..color = const Color(0xFFFFE3B8).withOpacity(0.34 * op));
    canvas.restore();
  }

  /// The Bat-Signal: a carbon-arc beam from the Taj roof up onto the cloud
  /// bank in the clear top-right corner, the emblem's shadow in its disc.
  /// ponytail: the two gradients are rebuilt each frame while lit — only
  /// ~26s in 5 min, and the envelope changes every frame anyway.
  void _paintBatSignal(Canvas canvas, Size size, double t, double env) {
    if (env <= 0) return;
    final sw = size.width, sh = size.height;
    final src = _projectorPos;
    final dst = Offset(sw * 0.935, sh * 0.30);
    final r = math.max(sw * 0.040, 34.0);
    final a = env * (0.94 + 0.06 * math.sin(t * 9.1) * math.sin(t * 3.7));
    const beam = Color(0xFFFFF6DC);
    final dir = dst - src;
    final n = Offset(-dir.dy, dir.dx) / dir.distance;
    void cone(double spread, double op) {
      canvas.drawPath(
        Path()
          ..addPolygon([
            src + n * 2.5,
            src - n * 2.5,
            dst - n * (r * spread),
            dst + n * (r * spread),
          ], true),
        Paint()
          ..shader = ui.Gradient.linear(src, dst,
              [beam.withOpacity(op * a), beam.withOpacity(op * 0.15 * a)]),
      );
    }

    cone(1.35, 0.06); // haze around the beam
    cone(1.0, 0.22);
    canvas.drawCircle(
      dst,
      r * 1.6,
      Paint()
        ..shader = ui.Gradient.radial(dst, r * 1.6,
            [beam.withOpacity(0.30 * a), beam.withOpacity(0)]),
    );
    canvas.drawCircle(dst, r, Paint()..color = beam.withOpacity(0.18 * a));
    canvas.save();
    canvas.translate(dst.dx, dst.dy);
    canvas.scale(r * 0.78, r * 0.78);
    canvas.drawPath(
        _batEmblem, Paint()..color = const Color(0xFF0A0F1F).withOpacity(0.72 * a));
    canvas.restore();
    // The lamp itself.
    canvas.drawCircle(src, 3.5, Paint()..color = beam.withOpacity(0.5 * a));
  }

  /// Layout aid: the phone band and the frosted card columns, so anything
  /// placed under them is obvious while the scene is being composed.
  void _paintDebugZones(Canvas canvas, Size size) {
    final w = size.width, h = size.height;
    canvas.drawRect(Rect.fromLTRB(w * _kPhoneLeft, 0, w * _kPhoneRight, h),
        Paint()..color = Colors.red.withOpacity(0.18));
    final glass = Paint()..color = Colors.yellow.withOpacity(0.14);
    canvas.drawRect(
        Rect.fromLTRB(w * _kClearLeft, h * 0.13, w * _kPhoneLeft, h * 0.87),
        glass);
    canvas.drawRect(
        Rect.fromLTRB(w * _kPhoneRight, h * 0.13, w * _kClearRight, h * 0.87),
        glass);
  }

  Path _buildBank(List<_BuildingSpec> specs, Size size) {
    final path = Path();
    for (final b in specs) {
      path.addRect(Rect.fromLTRB(b.xFrac * size.width,
          size.height * (1 - b.hFrac), (b.xFrac + b.wFrac) * size.width,
          size.height));
    }
    return path;
  }

  /// The Bombay roofline: generic towers with their roof furniture, then
  /// the landmarks, left to right along the shore.
  Path _buildSkyline(Size size) {
    final sw = size.width, sh = size.height;
    final path = Path();
    for (final b in _skyline) {
      final bx = b.xFrac * sw;
      final bw = b.wFrac * sw;
      final top = sh * (1 - b.hFrac);
      path.addRect(Rect.fromLTRB(bx, top, bx + bw, sh));
      // Stepped setback: a narrower tier above the core, so the roofline
      // steps instead of every tower ending in one flat slab.
      if (b.setback) {
        final inset = bw * 0.22;
        path.addRect(
            Rect.fromLTRB(bx + inset, _roofY(b, size), bx + bw - inset, top));
      }
      final f = _furniture(b, size);
      if (f.cap != null) path.addRect(f.cap!);
      if (f.tank != null) {
        path.addRRect(
            RRect.fromRectAndRadius(f.tank!, const Radius.circular(1.5)));
      }
      if (f.antenna != null) path.addRect(f.antenna!);
    }
    _addSeaLink(path, size);
    _addRajabai(path, size);
    _addAntilia(path, size);
    _addSupertall(path, size);
    _addTwinTowers(path, size);
    _addTajAndGateway(path, size);
    return path;
  }

  /// Flat-shaded "2.5D" facades over the silhouette: each tower gets a
  /// real Bombay facade colour on its lit front, a darker side face on the
  /// right (light comes off the sea, from the left) and a pale roof edge,
  /// so neighbouring towers read as separate blocks instead of one lump.
  /// Colours are pulled toward the sky colour so the city stays inside
  /// whatever palette is on, much further at night.
  /// ponytail: static per size, redrawn each frame — ~150 rect fills, still
  /// far less than _paintWindows. Cache into a Picture if it grows.
  void _paintBuildingRelief(Canvas canvas, Size size,
      [List<_BuildingSpec>? specsOrNull]) {
    final specs = specsOrNull ?? _skyline;
    final dark = model.darkSky;
    final base = Color.lerp(
        const Color(0xFF0D1530), model.color, dark ? 0.18 : 0.40)!;
    const facades = [
      Color(0xFFF0DDB8), // sunlit cream
      Color(0xFFB3B6C2), // concrete
      Color(0xFFD0704F), // terracotta
      Color(0xFF3F9AB0), // teal glass
      Color(0xFF6A82A8), // blue-grey
      Color(0xFFE0A8A8), // pink
      Color(0xFFF2E2C4), // limewash
    ];
    final op = dark ? 0.88 : 0.80;
    final face = Paint();
    final side = Paint();
    final roof = Paint();
    final slabLight = Paint()..color = Colors.white.withOpacity(dark ? 0.10 : 0.16);
    // Anime cel shading: shadows are a cool blue-violet, never black, and
    // every lit edge gets a crisp rim of light with an ink line beside it.
    const shade = Color(0xFF26305C);
    final slabShadow = Paint()..color = shade.withOpacity(0.20);
    final rim = Paint()
      ..color = (dark ? const Color(0xFFFFE0B0) : Colors.white)
          .withOpacity(dark ? 0.16 : 0.32);
    final ink = Paint()..color = const Color(0xFF141A33).withOpacity(dark ? 0.30 : 0.42);
    final mullion = Paint()..color = Colors.white.withOpacity(0.10);
    final stain = Paint()..color = Colors.black.withOpacity(0.09);
    final core = Paint()..color = Colors.white.withOpacity(0.07);
    final mast = Paint()..color = Colors.black.withOpacity(0.35);
    final castShadow = Paint()..color = shade.withOpacity(0.22);
    // Everything here lives inside the bank's silhouette, so clip to it:
    // cast shadows then fall on the neighbouring tower, never on the sky.
    canvas.save();
    canvas.clipPath(specsOrNull == null ? _skylinePath! : _nearPath!);

    // One block of a tower: lit front, shaded side, parapet. The front
    // carries what makes it read as a building: balcony slabs every floor
    // on flats, a sky-reflecting curtain wall with mullions on glass
    // offices, monsoon streaks on old concrete.
    void block(Color c, double l, double top, double r, double bottom,
        {int kind = 0, double floorH = 0, int seed = 0}) {
      final sideW = math.max(2.0, (r - l) * 0.20);
      final fr = r - sideW;
      face.color = c.withOpacity(op);
      side.color = Color.lerp(c, shade, dark ? 0.58 : 0.48)!.withOpacity(op);
      roof.color = Color.lerp(c, Colors.white, 0.30)!.withOpacity(op);
      canvas.drawRect(Rect.fromLTRB(l, top, fr, bottom), face);
      if (kind == 1) {
        final rect = Rect.fromLTRB(l, top, fr, bottom);
        final glass = _cachedShader('glass$seed', 0, size, () {
          return LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [
              Colors.white.withOpacity(dark ? 0.10 : 0.30),
              Colors.black.withOpacity(0.18),
            ],
          ).createShader(rect);
        });
        canvas.drawRect(rect, Paint()..shader = glass);
        // Wide panel joints, not a mesh, and a sky reflection sweeping
        // diagonally across the glass: that is what says "glass" in 2D.
        for (var x = l + 3.5; x < fr; x += 7.0) {
          canvas.drawRect(Rect.fromLTWH(x, top, 0.7, bottom - top), mullion);
        }
        final w = fr - l;
        canvas.save();
        canvas.clipRect(rect);
        canvas.drawPath(
            Path()
              ..addPolygon([
                Offset(l - w * 0.2, top),
                Offset(l + w * 0.25, top),
                Offset(l + w * 1.05, bottom),
                Offset(l + w * 0.6, bottom),
              ], true),
            Paint()..color = Colors.white.withOpacity(dark ? 0.06 : 0.16));
        // Hard-edged specular streak: the anime glass highlight.
        canvas.drawPath(
            Path()
              ..addPolygon([
                Offset(l + w * 0.05, top),
                Offset(l + w * 0.16, top),
                Offset(l + w * 0.96, bottom),
                Offset(l + w * 0.85, bottom),
              ], true),
            Paint()..color = Colors.white.withOpacity(dark ? 0.10 : 0.30));
        canvas.restore();
      } else {
        if (kind == 0 && seed % 5 < 2) {
          // Lift and stair core: a lighter vertical band.
          canvas.drawRect(
              Rect.fromLTRB(l + (fr - l) * 0.08, top, l + (fr - l) * 0.22,
                  bottom),
              core);
        }
        if (floorH > 0) {
          for (var y = top + floorH; y < bottom - 2; y += floorH) {
            canvas.drawRect(Rect.fromLTRB(l, y, fr, y + 0.9), slabLight);
            canvas.drawRect(Rect.fromLTRB(l, y + 0.9, fr, y + 1.8), slabShadow);
          }
        }
        if (kind == 2) {
          final rnd = math.Random(seed + 5);
          for (var i = 0; i < 3; i++) {
            final x = l + (fr - l) * rnd.nextDouble();
            canvas.drawRect(
                Rect.fromLTWH(x, top, 1.2,
                    (bottom - top) * (0.25 + rnd.nextDouble() * 0.35)),
                stain);
          }
        }
      }
      canvas.drawRect(Rect.fromLTRB(fr, top, r, bottom), side);
      canvas.drawRect(Rect.fromLTRB(l, top, r, top + 1.6), roof);
      canvas.drawRect(Rect.fromLTRB(l, top + 1.6, r, top + 2.6), slabShadow);
      // Rim light down the lit (left) edge, ink line at the corner.
      canvas.drawRect(Rect.fromLTRB(l, top, l + 1.0, bottom), rim);
      canvas.drawRect(Rect.fromLTRB(fr - 0.3, top, fr + 0.4, bottom), ink);
      // Shadow thrown onto whatever stands to the right.
      canvas.drawRect(
          Rect.fromLTRB(r, top + 3, r + (r - l) * 0.30, bottom), castShadow);
    }

    for (final b in specs) {
      if (b.isLandmark) continue; // painted below, in their own materials
      final rnd = math.Random(b.seed + 2);
      var c = facades[rnd.nextInt(facades.length)];
      if (b.kind == 1) c = const Color(0xFF5F8FA8); // blue-green glass
      c = Color.lerp(c, base, dark ? 0.62 : 0.30)!;
      final l = b.xFrac * size.width, r = l + b.wFrac * size.width;
      final top = size.height * (1 - b.hFrac);
      // Floors line up with the window grid: one floor per window row.
      final floorH = 2 * (size.height - top) / (2 * b.rows + 1);
      block(c, l, top, r, size.height,
          kind: b.kind, floorH: floorH, seed: b.seed);
      if (b.setback) {
        final inset = (r - l) * 0.22;
        block(c, l + inset, _roofY(b, size), r - inset, top,
            kind: b.kind, floorH: floorH, seed: b.seed);
        // The tier's shadow on the core's roof.
        canvas.drawRect(Rect.fromLTRB(l, top, r, top + 2.5), slabShadow);
      }
      // Roof furniture in the same material: lift room as a small block,
      // the water tank a darker drum with a highlight, the mast black.
      final f = _furniture(b, size);
      if (f.cap != null) {
        block(c, f.cap!.left, f.cap!.top, f.cap!.right, f.cap!.bottom);
      }
      if (f.tank != null) {
        canvas.drawRRect(
            RRect.fromRectAndRadius(f.tank!, const Radius.circular(1.5)),
            Paint()..color = Color.lerp(c, Colors.black, 0.25)!.withOpacity(op));
        canvas.drawRect(
            Rect.fromLTWH(f.tank!.left + 1, f.tank!.top + 0.8, 1.2,
                f.tank!.height - 1.6),
            Paint()..color = Colors.white.withOpacity(0.25));
      }
      if (f.antenna != null) canvas.drawRect(f.antenna!, mast);
    }
    canvas.restore();
    if (specsOrNull == null) _paintLandmarkFacades(canvas, size, base);
  }

  /// Rooftop furniture for a tower, placed on its highest tier. Built from
  /// the tower's own seed so the silhouette and the painted version agree.
  _Furniture _furniture(_BuildingSpec b, Size size) {
    final sw = size.width, sh = size.height;
    final bx = b.xFrac * sw, bw = b.wFrac * sw;
    var roof = sh * (1 - b.hFrac), l = bx, r = bx + bw;
    if (b.setback) {
      roof = _roofY(b, size);
      l += bw * 0.22;
      r -= bw * 0.22;
    }
    final rw = r - l;
    final rnd = math.Random(b.seed + 1);
    final f = _Furniture();
    if (b.cap) {
      final cw = rw * (0.30 + rnd.nextDouble() * 0.25);
      final cx = l + rw * (0.15 + rnd.nextDouble() * 0.50);
      f.cap = Rect.fromLTRB(cx, roof - sh * 0.008, cx + cw, roof);
    }
    if (b.tank) {
      final tx = l + rw * (0.55 + rnd.nextDouble() * 0.25);
      f.tank = Rect.fromLTWH(tx, roof - 5, math.min(7, rw * 0.22), 5);
    }
    if (b.antenna) {
      final ax = l + rw * (0.20 + rnd.nextDouble() * 0.30);
      final ah = sh * (0.010 + rnd.nextDouble() * 0.008);
      f.antenna = Rect.fromLTWH(ax, roof - ah, 1.2, ah + 2);
    }
    return f;
  }

  /// Deck level of the Sea Link — the real deck runs dead flat.
  double _deckY(Size size) => size.height * 0.948;

  /// Bandra-Worli Sea Link, landed properly: the deck rises out of a
  /// Bandra headland (with a pair of palms), arcs over the cable-stayed
  /// span and comes ashore on the Worli side beneath the city. Cable fans
  /// and the parapet go into [_cablePath] to be stroked, not filled.
  void _addSeaLink(Path path, Size size) {
    final sw = size.width, sh = size.height;
    _pylonTips.clear();

    final deckY = _deckY(size);
    final deckB = deckY + sh * 0.006;
    // Dead-level deck, shore to shore. Runs a touch past the cable span so
    // the right end tucks under the Worli headland instead of ending mid-air.
    path.addRect(Rect.fromLTRB(0, deckY, sw * 0.280, deckB));

    // Approach piers only — the cable span hangs free.
    for (final xf in const [0.024, 0.048, 0.218, 0.242]) {
      path.addRect(Rect.fromLTWH(sw * xf, deckB, sw * 0.0028, sh - deckB));
    }

    // Parapet railing along the whole deck.
    final cables = Path()
      ..moveTo(0, deckY - 2.5)
      ..lineTo(sw * 0.280, deckY - 2.5);

    for (final pf in const [0.072, 0.186]) {
      final cx = sw * pf;
      final topY = sh * 0.868;
      final legW = sw * 0.0042;
      // Single tapered tower: one solid needle from the deck up to the
      // spire, a touch wider at its base. A forked inverted-Y reads as
      // snapped in two at this size (the mast meets the legs only at a
      // hairline point), so the pylon is kept as one continuous shape, with
      // a single pier carrying it down into the sea. Wound the same way as
      // the deck/pier rects (top-left → clockwise) so the nonZero fill adds
      // instead of cancelling where it overlaps them into a hole.
      path.addPolygon([
        Offset(cx - legW * 0.5, topY),
        Offset(cx + legW * 0.5, topY),
        Offset(cx + legW * 1.4, deckB),
        Offset(cx - legW * 1.4, deckB),
      ], true);
      path.addRect(Rect.fromLTRB(cx - legW * 1.1, deckB, cx + legW * 1.1, sh));
      _pylonTips.add(Offset(cx, topY));
      // Semi-fan of stays anchored along the deck.
      for (final k in const [0.016, 0.026, 0.036, 0.046, 0.056]) {
        cables
          ..moveTo(cx, topY + 2)
          ..lineTo(sw * (pf - k), deckY)
          ..moveTo(cx, topY + 2)
          ..lineTo(sw * (pf + k), deckY);
      }
    }
    _cablePath = cables;

    // Bandra headland the bridge rises from, palms on its crest.
    path.addPath(
        Path()
          ..moveTo(-4, sh)
          ..lineTo(-4, sh * 0.938)
          ..quadraticBezierTo(sw * 0.016, sh * 0.928, sw * 0.038, sh * 0.958)
          ..quadraticBezierTo(sw * 0.050, sh * 0.975, sw * 0.058, sh)
          ..close(),
        Offset.zero);
    _addPalm(path, size, 0.018, 0.938, sh * 0.020, 0.12);
    _addPalm(path, size, 0.030, 0.952, sh * 0.016, -0.10);

    // Worli headland the deck comes ashore on: it rises above deck level
    // right where the span ends, so the road runs into the land instead of
    // stopping at an exposed cliff, then eases down toward the city.
    path.addPath(
        Path()
          ..moveTo(sw * 0.238, sh)
          ..quadraticBezierTo(sw * 0.256, sh * 0.952, sw * 0.280, sh * 0.930)
          ..quadraticBezierTo(sw * 0.300, sh * 0.918, sw * 0.320, sh * 0.924)
          ..lineTo(sw * 0.332, sh)
          ..close(),
        Offset.zero);
  }

  /// A tiny leaning palm: filled trunk sliver and five drooping fronds.
  void _addPalm(
      Path path, Size size, double xf, double baseYf, double h, double lean) {
    final bx = size.width * xf;
    final by = size.height * baseYf;
    final tip = Offset(bx + lean * h * 3, by - h);
    path.addPolygon([
      Offset(bx - 1.2, by),
      Offset(bx + 1.2, by),
      tip + const Offset(0.9, 0),
      tip - const Offset(0.9, 0),
    ], true);
    for (var i = 0; i < 5; i++) {
      final a = math.pi * (0.15 + 0.70 * i / 4);
      final end = tip +
          Offset(math.cos(a), -math.sin(a) * 0.55) * (h * 0.55) +
          Offset(0, h * 0.16);
      path.addPolygon([
        tip - const Offset(0, 1),
        end,
        end + const Offset(0, 1.6),
        tip + const Offset(0, 1),
      ], true);
    }
  }

  /// Life around the Sea Link: fishing boats bobbing off the koliwada,
  /// moon-glints on the water, late-night traffic gliding across the
  /// deck, and aviation lights pulsing on the pylon tips.
  void _paintSeaLink(Canvas canvas, Size size, double t, Color base) {
    final dark = model.darkSky;

    final hullPaint = Paint()..color = base.withOpacity(dark ? 0.72 : 0.45);
    // Boats bob harder for a few seconds after the sea is tapped.
    final excite =
        ((SkyEvents.instance.boatExciteUntil - t) / 6).clamp(0.0, 1.0);
    void boat(double xf, double yf, double phase) {
      final x = size.width * xf;
      final y = size.height * yf +
          math.sin(t * (0.55 + excite * 1.4) + phase) * (1.6 + excite * 2.6);
      final hull = Path()
        ..moveTo(x - 7, y)
        ..lineTo(x + 7, y)
        ..quadraticBezierTo(x + 3.5, y + 4, x, y + 4)
        ..quadraticBezierTo(x - 3.5, y + 4, x - 7, y);
      canvas.drawPath(hull, hullPaint);
      canvas.drawRect(Rect.fromLTWH(x - 0.5, y - 6, 1, 6), hullPaint);
      if (dark) {
        canvas.drawCircle(Offset(x, y - 6), 2.4,
            Paint()..color = const Color(0xFFFFC77D).withOpacity(0.14));
        canvas.drawCircle(Offset(x, y - 6), 0.9,
            Paint()..color = const Color(0xFFFFC77D).withOpacity(0.70));
      }
    }

    boat(0.118, 0.972, 0.0);
    boat(0.226, 0.981, 2.6);
    _paintDeckTraffic(canvas, size, t);

    if (!dark) return;
    _paintTricolor(canvas, size, t);

    // Moonlight shimmering on the sea.
    final glint = Paint()
      ..strokeWidth = 1.0
      ..strokeCap = StrokeCap.round;
    for (final g in _seaGlints) {
      final tw = 0.5 + 0.5 * math.sin(t * g.speed + g.phase);
      glint.color = Colors.white.withOpacity(0.028 + 0.075 * tw);
      final x = size.width * g.xFrac + math.sin(t * 0.12 + g.phase * 3) * 6;
      final y = size.height * g.yFrac;
      canvas.drawLine(Offset(x, y), Offset(x + g.len, y), glint);
    }

    // Lamp posts along the deck and their smears on the water: the Sea
    // Link at night is a string of lights doubled in the sea.
    final deckY = _deckY(size);
    const lampC = Color(0xFFFFE2A8);
    final lamp = Paint()..color = lampC.withOpacity(0.70);
    final smear = Paint()
      ..strokeWidth = 1.6
      ..strokeCap = StrokeCap.round;
    // 17 lamps: the deck beyond x 0.235 runs into the Worli headland, and
    // reflections on land look like water climbing the hill.
    for (var i = 0; i < 17; i++) {
      final x = size.width * (0.012 + i * 0.0135);
      canvas.drawCircle(Offset(x, deckY - 3.5), 0.9, lamp);
      final sway = math.sin(t * 0.9 + i * 1.3);
      smear.color = lampC.withOpacity(0.05 + 0.03 * sway);
      canvas.drawLine(
          Offset(x + sway * 1.2, deckY + size.height * 0.010),
          Offset(x - sway * 1.2, deckY + size.height * 0.034),
          smear);
    }

    // Aviation lights on the pylon tips, pulsing out of phase, with a red
    // thread of reflection under each.
    for (var i = 0; i < _pylonTips.length; i++) {
      final pulse = math
          .pow(0.5 + 0.5 * math.sin(t * 2 * math.pi / 4.7 + i * math.pi), 4)
          .toDouble();
      canvas.drawCircle(_pylonTips[i], 3.0,
          Paint()..color = const Color(0xFFFF6B6B).withOpacity(0.10 * pulse));
      canvas.drawCircle(
          _pylonTips[i],
          1.1,
          Paint()
            ..color = const Color(0xFFFF8A8A).withOpacity(0.25 + 0.50 * pulse));
      smear.color = const Color(0xFFFF8A8A).withOpacity(0.07 * pulse);
      canvas.drawLine(
          Offset(_pylonTips[i].dx, deckY + size.height * 0.012),
          Offset(_pylonTips[i].dx, deckY + size.height * 0.045),
          smear);
    }
  }

  /// Sea Link traffic that follows the visitor's real clock: dense
  /// headlight/taillight streams at rush hour, a trickle after midnight.
  /// By day the same cars read as small dark bodies instead of lights.
  void _paintDeckTraffic(Canvas canvas, Size size, double t) {
    final dark = model.darkSky;
    final hour = DateTime.now().hour;
    final rush = (hour >= 8 && hour <= 11) || (hour >= 18 && hour <= 22);
    final cars = rush ? 9 : (hour >= 1 && hour <= 5 ? 2 : 5);
    for (var i = 0; i < cars; i++) {
      final period = 9.0 + (i * 2.9) % 7;
      final crossing = 6.5 + (i * 0.83) % 2.5;
      final local = (t + i * 4.1) % period;
      if (local >= crossing) continue;
      final f = local / crossing;
      final ltr = i.isEven;
      final xf = ltr ? 0.030 + f * 0.220 : 0.250 - f * 0.220;
      final pos = Offset(size.width * xf, _deckY(size) - 2.0);
      final fade = math.min(math.min(f / 0.10, (1 - f) / 0.10), 1.0);
      if (dark) {
        final c = ltr ? const Color(0xFFFFE9B8) : const Color(0xFFFF7A6B);
        canvas.drawCircle(
            pos, 2.6, Paint()..color = c.withOpacity(0.10 * fade));
        canvas.drawCircle(
            pos, 1.0, Paint()..color = c.withOpacity(0.75 * fade));
      } else {
        canvas.drawRRect(
            RRect.fromRectAndRadius(
                Rect.fromCenter(center: pos, width: 4.5, height: 2.2),
                const Radius.circular(1)),
            Paint()..color = const Color(0xFF33415C).withOpacity(0.50 * fade));
      }
    }
  }

  /// On Independence Day and Republic Day the real Sea Link is floodlit
  /// in the tricolor — three soft saffron/white/green washes over the
  /// cable span at night.
  void _paintTricolor(Canvas canvas, Size size, double t) {
    final now = DateTime.now();
    final national = (now.month == 8 && now.day == 15) ||
        (now.month == 1 && now.day == 26);
    if (!national) return;
    const cs = [Color(0xFFFF9933), Colors.white, Color(0xFF138808)];
    for (var i = 0; i < 3; i++) {
      final cx = size.width * (0.075 + 0.055 * i);
      final cy = _deckY(size) - size.height * 0.020;
      final r = size.width * 0.045;
      final shader = _cachedShader('tri$i', 0, size, () {
        return RadialGradient(
          colors: [cs[i].withOpacity(0.20), cs[i].withOpacity(0)],
        ).createShader(Rect.fromCircle(center: Offset.zero, radius: r));
      });
      canvas.save();
      canvas.translate(cx, cy);
      canvas.scale(1, 0.45);
      canvas.drawCircle(Offset.zero, r, Paint()..shader = shader);
      canvas.restore();
    }
  }

  /// A distant ship crossing the open sea beyond the Sea Link — drawn
  /// before the skyline so the bridge passes in front of it.
  void _paintShip(Canvas canvas, Size size, double t, Color base) {
    const period = 160.0, crossing = 120.0;
    final local = t % period;
    if (local >= crossing) return;
    final rnd = math.Random((t ~/ period) * 641 + 37);
    final ltr = rnd.nextBool();
    final frac = local / crossing;
    final x = size.width * (ltr ? 0.01 + 0.25 * frac : 0.26 - 0.25 * frac);
    final y = size.height * 0.940;
    final fade =
        math.min(math.min(local / 6, (crossing - local) / 6), 1.0);
    final hull = Paint()..color = base.withOpacity(0.50 * fade);
    canvas.drawRect(Rect.fromLTWH(x - 9, y - 2.5, 18, 2.5), hull);
    canvas.drawRect(Rect.fromLTWH(x - 3, y - 5, 6, 2.5), hull);
    if (model.darkSky) {
      canvas.drawCircle(Offset(x, y - 6), 1.0,
          Paint()..color = const Color(0xFFFFC77D).withOpacity(0.60 * fade));
    }
  }

  /// A tower going up on the Bandra shore, the way they really look here:
  /// cast floor slabs on columns, the top floors still open to the sky,
  /// green safety netting wrapped round the lower ones, and a trussed
  /// tower crane slewing slowly overhead with a slab on the hook.
  void _paintCrane(Canvas canvas, Size size, double t, Color base) {
    final sw = size.width, sh = size.height;
    final dark = model.darkSky;
    final bx = sw * 0.040, bw = sw * 0.020;
    final top = sh * 0.868;
    final floorH = sh * 0.011;
    final floors = ((sh - top) / floorH).floor();
    final frame = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.0
      ..color = base.withOpacity(dark ? 0.70 : 0.40);
    final tie = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 0.5
      ..color = frame.color;
    final slab = Paint()..color = base.withOpacity(dark ? 0.75 : 0.45);

    // The frame: a shadowed interior so it has depth, lighter concrete
    // slabs with a shadow line under each, thin columns.
    canvas.drawRect(Rect.fromLTRB(bx, top, bx + bw, sh),
        Paint()..color = Colors.black.withOpacity(dark ? 0.22 : 0.16));
    final concrete = Paint()
      ..color = Color.lerp(const Color(0xFFCFC9BD), base, dark ? 0.55 : 0.25)!
          .withOpacity(dark ? 0.85 : 0.80);
    final shadowLine = Paint()..color = Colors.black.withOpacity(0.22);
    for (var i = 0; i <= floors; i++) {
      final y = top + floorH * i;
      canvas.drawRect(Rect.fromLTWH(bx, y, bw, 1.8), concrete);
      canvas.drawRect(Rect.fromLTWH(bx, y + 1.8, bw, 1.0), shadowLine);
    }
    for (final f in const [0.0, 0.34, 0.67, 1.0]) {
      canvas.drawRect(
          Rect.fromLTWH(bx + bw * f - 0.6, top, 1.2, sh - top), concrete);
    }
    // Rebar bristling from the top slab, waiting for the next pour.
    final rebar = Paint()..color = Colors.black.withOpacity(0.5);
    for (var i = 0; i < 7; i++) {
      canvas.drawRect(
          Rect.fromLTWH(bx + bw * (0.08 + i * 0.14), top - 4, 0.8, 4), rebar);
    }
    // Green safety net: translucent HDPE mesh hung in panels off the
    // scaffold, so the slabs ghost through it, each panel a slightly
    // different shade, the top edge sagging between its ties, dark seams
    // where panels overlap, one panel missing by the hoist.
    final netTop = top + floorH * (floors * 0.35).floorToDouble();
    final nrnd = math.Random(77);
    const ties = 4;
    final tieW = bw / ties;
    final panelH = floorH * 2;
    // Sagging top edge: the mesh droops between its ties, so the panels
    // are clipped to a scalloped outline rather than a straight cut.
    final sagEdge = Path()..moveTo(bx, netTop);
    for (var i = 0; i < ties; i++) {
      final x0 = bx + tieW * i, x1 = x0 + tieW;
      sagEdge.quadraticBezierTo((x0 + x1) / 2, netTop + 2.4, x1, netTop);
    }
    final sag = Path.from(sagEdge)
      ..lineTo(bx + bw, sh)
      ..lineTo(bx, sh)
      ..close();
    canvas.save();
    canvas.clipPath(sag);
    for (var py = netTop; py < sh; py += panelH) {
      for (var i = 0; i < ties; i++) {
        final px = bx + tieW * i;
        if (py == netTop + panelH * 2 && i == ties - 1) continue; // gap
        final tint = 0.42 + nrnd.nextDouble() * 0.18;
        canvas.drawRect(
            Rect.fromLTWH(px, py, tieW, panelH),
            Paint()
              ..color = Color.lerp(const Color(0xFF2F7F5C),
                      const Color(0xFF5BA37C), nrnd.nextDouble())!
                  .withOpacity(dark ? tint * 0.75 : tint));
      }
      // Overlap seam under each row of panels.
      canvas.drawRect(Rect.fromLTWH(bx, py + panelH - 1, bw, 1),
          Paint()..color = Colors.black.withOpacity(0.14));
    }
    // Mesh hint: faint weave lines.
    final weave = Paint()..color = Colors.white.withOpacity(0.05);
    for (var y = netTop + 2; y < sh; y += 2.0) {
      canvas.drawRect(Rect.fromLTWH(bx, y, bw, 0.5), weave);
    }
    canvas.restore();
    // Lit edge along the drooping top.
    canvas.drawPath(
        sagEdge,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 0.8
          ..color = Colors.white.withOpacity(0.16));
    // Scaffold: standards at every tie, a ledger every floor.
    final pole = Paint()..color = Colors.black.withOpacity(0.35);
    for (var i = 0; i <= ties; i++) {
      canvas.drawRect(
          Rect.fromLTWH(bx + tieW * i - 0.4, netTop - 2, 0.8, sh - netTop + 2),
          pole);
    }
    for (var y = netTop + floorH; y < sh; y += floorH) {
      canvas.drawRect(Rect.fromLTWH(bx, y, bw, 0.5), pole);
    }
    // Material hoist on the right face, its cage creeping up and down.
    final railX = bx + bw + 1.5;
    canvas.drawRect(Rect.fromLTWH(railX, top, 0.8, sh - top), rebar);
    final cageY = top + (sh - top) * (0.5 + 0.42 * math.sin(t * 0.08));
    canvas.drawRect(Rect.fromLTWH(railX - 1.5, cageY, 3.8, 4.5),
        Paint()..color = const Color(0xFFE0B040).withOpacity(0.8));
    // One lit floor at night: the night shift pouring concrete.
    if (dark) {
      canvas.drawRect(
          Rect.fromLTWH(bx + 1, netTop + floorH + 1.5, bw - 2, floorH - 2.5),
          Paint()
            ..color = const Color(0xFFFFE8B0)
                .withOpacity(0.10 + 0.04 * math.sin(t * 2.0)));
    }

    // Tower crane beside the frame: trussed mast, trussed jib held by
    // pendants from the apex, counter-jib with its weight.
    final mastX = bx + bw + sw * 0.006;
    const mastW = 2.4;
    final mastTop = top - sh * 0.050;
    canvas.drawLine(
        Offset(mastX - mastW, sh), Offset(mastX - mastW, mastTop), frame);
    canvas.drawLine(
        Offset(mastX + mastW, sh), Offset(mastX + mastW, mastTop), frame);
    for (var y = mastTop; y < sh; y += 5) {
      canvas.drawLine(Offset(mastX - mastW, y), Offset(mastX + mastW, y + 5), tie);
    }
    // Slew reads in silhouette as the jib stretching and shrinking; it
    // always reaches out over the sea so the crane never goes edge-on.
    final reach = 0.35 + 0.65 * (0.5 + 0.5 * math.sin(t * 0.045));
    final jib = sw * 0.034 * reach;
    final tip = Offset(mastX + jib, mastTop);
    final tail = Offset(mastX - jib * 0.38, mastTop);
    final apex = Offset(mastX, mastTop - sh * 0.014);
    canvas.drawLine(tail, tip, frame);
    canvas.drawLine(
        tail + const Offset(0, -2.5), tip + const Offset(0, -2.5), tie);
    const segs = 8;
    for (var i = 0; i < segs; i++) {
      final a = Offset.lerp(tail, tip, i / segs)!;
      final b = Offset.lerp(tail, tip, (i + 1) / segs)! + const Offset(0, -2.5);
      canvas.drawLine(a, b, tie);
    }
    canvas.drawLine(Offset(mastX, mastTop), apex, frame);
    canvas.drawLine(apex, Offset.lerp(tail, tip, 0.78)!, tie);
    canvas.drawLine(apex, tail, tie);
    canvas.drawRect(
        Rect.fromCenter(center: tail + const Offset(0, 2.5), width: 5, height: 4),
        slab);
    // Hook with a slab on it, creeping up and down and swinging a touch.
    final trolley = Offset.lerp(Offset(mastX, mastTop), tip, 0.7)!;
    final hy = mastTop + sh * (0.020 + 0.012 * math.sin(t * 0.03 + 1));
    final swing = math.sin(t * 0.6) * 1.2;
    canvas.drawLine(trolley, Offset(trolley.dx + swing, hy), tie);
    canvas.drawRect(
        Rect.fromCenter(
            center: Offset(trolley.dx + swing, hy + 1.5), width: 7, height: 2.5),
        slab);
    if (dark) {
      final blink =
          math.pow(0.5 + 0.5 * math.sin(t * 2 * math.pi / 2.7), 6).toDouble();
      canvas.drawCircle(apex, 1.3,
          Paint()..color = const Color(0xFFFF8A8A).withOpacity(0.5 * blink));
    }
  }


  /// Rajabai clock tower: shaft, a wider clock stage, pyramidal spire and
  /// corner pinnacles; the face position is kept for the night glow.
  void _addRajabai(Path skyline, Size size) {
    final path = Path();
    final sw = size.width, sh = size.height;
    // In the clear right corner, beside the phone: Fort is next to Colaba
    // anyway, and the Gothic spire is Batman's perch.
    final cx = sw * 0.834;
    final bw = sw * 0.016;
    final stageTop = sh * 0.882;
    _perchPos = Offset(cx, stageTop - sh * 0.026);
    final stageBottom = stageTop + sh * 0.022;
    path.addRect(Rect.fromLTRB(cx - bw * 0.5, stageBottom, cx + bw * 0.5, sh));
    path.addRect(
        Rect.fromLTRB(cx - bw * 0.66, stageTop, cx + bw * 0.66, stageBottom));
    path.addPolygon([
      Offset(cx - bw * 0.55, stageTop),
      Offset(cx + bw * 0.55, stageTop),
      Offset(cx, stageTop - sh * 0.026),
    ], true);
    for (final s in const [-1.0, 1.0]) {
      final px = cx + s * bw * 0.66;
      path.addPolygon([
        Offset(px - bw * 0.10, stageTop),
        Offset(px + bw * 0.10, stageTop),
        Offset(px, stageTop - sh * 0.009),
      ], true);
    }
    _clockPos = Offset(cx, stageTop + sh * 0.011);
    _clockR = bw * 0.18;
    skyline.addPath(path, Offset.zero);
    _rajabaiPath = path;
  }

  /// Antilia: a narrow core with wider cantilevered decks at odd heights.
  void _addAntilia(Path skyline, Size size) {
    final path = Path();
    final sw = size.width, sh = size.height;
    const xf = 0.690, wf = 0.024, hf = 0.165;
    final bx = sw * xf, bw = sw * wf;
    final top = sh * (1 - hf);
    final cx = bx + bw / 2;
    path.addRect(Rect.fromLTRB(bx, top, bx + bw, sh));
    // Cantilevered setback slabs, tapering narrower toward the top so the
    // tower reads as one sculpted supertall instead of a stack of equal
    // bars — and kept clear of the neighbour on the left.
    const decks = [
      [0.74, 1.30],
      [0.52, 1.18],
      [0.30, 1.08],
      [0.06, 0.98],
    ];
    for (final d in decks) {
      path.addRect(Rect.fromCenter(
          center: Offset(cx, top + sh * hf * d[0]),
          width: bw * d[1],
          height: sh * 0.008));
    }
    skyline.addPath(path, Offset.zero);
    _antiliaPath = path;
  }

  /// A World One-style supertall: tapered crown and a spire that carries
  /// the aircraft-warning beacon.
  void _addSupertall(Path skyline, Size size) {
    final path = Path();
    final sw = size.width, sh = size.height;
    const xf = 0.300, wf = 0.022, hf = 0.200;
    final bx = sw * xf, bw = sw * wf;
    final top = sh * (1 - hf);
    final cx = bx + bw / 2;
    path.addRect(Rect.fromLTRB(bx, top, bx + bw, sh));
    path.addPolygon([
      Offset(bx, top),
      Offset(bx + bw, top),
      Offset(cx + bw * 0.12, top - sh * 0.020),
      Offset(cx - bw * 0.12, top - sh * 0.020),
    ], true);
    final spireTop = top - sh * 0.042;
    path.addRect(Rect.fromLTRB(cx - 0.8, spireTop, cx + 0.8, top - sh * 0.018));
    _beaconPos = Offset(cx, spireTop);
    skyline.addPath(path, Offset.zero);
    _supertallPath = path;
  }

  /// The Imperial twins: matching towers with stepped crowns.
  void _addTwinTowers(Path skyline, Size size) {
    final sw = size.width, sh = size.height;
    _twinPaths.clear();
    for (final xf in const [0.746, 0.783]) {
      final path = Path();
      final bx = sw * xf;
      final bw = sw * 0.018;
      final top = sh * 0.850;
      path.addRect(Rect.fromLTRB(bx, top, bx + bw, sh));
      path.addRect(
          Rect.fromLTRB(bx + bw * 0.15, top - sh * 0.008, bx + bw * 0.85, top));
      path.addRect(
          Rect.fromLTRB(bx + bw * 0.32, top - sh * 0.015, bx + bw * 0.68, top));
      skyline.addPath(path, Offset.zero);
      _twinPaths.add(path);
    }
  }

  Path _dome(double cx, double baseY, double r) => Path()
    ..moveTo(cx - r, baseY)
    ..arcTo(Rect.fromCircle(center: Offset(cx, baseY), radius: r), math.pi,
        math.pi, false)
    ..close();

  /// Taj Palace's dome and turrets over its block, and the Gateway of
  /// India with its arch cut out, side by side on the waterfront.
  void _addTajAndGateway(Path skyline, Size size) {
    final sw = size.width, sh = size.height;

    final taj = Path();
    const txf = 0.852, twf = 0.056, thf = 0.068;
    final tx = sw * txf, tw = sw * twf;
    final tTop = sh * (1 - thf);
    final tcx = tx + tw / 2;
    final domeR = tw * 0.16;
    _projectorPos = Offset(tx + tw * 0.82, tTop - 1.5);
    taj.addRect(Rect.fromLTRB(tx, tTop, tx + tw, sh));
    taj.addRect(Rect.fromCenter(
        center: Offset(tcx, tTop - sh * 0.004),
        width: domeR * 2.4,
        height: sh * 0.008));
    taj.addPath(_dome(tcx, tTop - sh * 0.008, domeR), Offset.zero);
    for (final f in const [0.06, 0.94]) {
      final px = tx + tw * f;
      taj.addRect(Rect.fromCenter(
          center: Offset(px, tTop - sh * 0.005),
          width: tw * 0.07,
          height: sh * 0.010));
      taj.addPath(_dome(px, tTop - sh * 0.010, tw * 0.045), Offset.zero);
    }
    skyline.addPath(taj, Offset.zero);
    _tajPath = taj;

    const gxf = 0.930, gwf = 0.042, ghf = 0.052;
    final gx = sw * gxf, gw = sw * gwf;
    final gTop = sh * (1 - ghf);
    final gcx = gx + gw / 2;
    var gate = Path()
      ..addRect(Rect.fromLTRB(gx, gTop, gx + gw, sh))
      ..addRect(Rect.fromLTRB(
          gcx - gw * 0.20, gTop - sh * 0.010, gcx + gw * 0.20, gTop));
    gate = Path.combine(PathOperation.difference, gate, _gatewayArch(size));
    gate.addPath(_dome(gcx, gTop - sh * 0.010, gw * 0.13), Offset.zero);
    for (final f in const [0.08, 0.92]) {
      gate.addPath(_dome(gx + gw * f, gTop, gw * 0.09), Offset.zero);
    }
    skyline.addPath(gate, Offset.zero);
    _gatePath = gate;
  }

  /// The Gateway's central arch, cut out of its block and later painted
  /// dark (floodlit amber at night) so it reads as a deep opening.
  Path _gatewayArch(Size size) {
    final sw = size.width, sh = size.height;
    final gw = sw * 0.042, gcx = sw * 0.930 + gw / 2;
    final archW = gw * 0.34;
    final springY = sh * 0.978;
    return Path()
      ..moveTo(gcx - archW / 2, sh)
      ..lineTo(gcx - archW / 2, springY)
      ..arcTo(Rect.fromCircle(center: Offset(gcx, springY), radius: archW / 2),
          math.pi, math.pi, false)
      ..lineTo(gcx + archW / 2, sh)
      ..close();
  }

  /// Landmarks get their real materials and proper shading instead of a
  /// generic block with a side strip: buff Kurla stone for Rajabai with
  /// lancet windows and a cornice, the Taj's cream facade with four floors
  /// of arched windows, corner turrets and a sphere-shaded red dome,
  /// basalt for the Gateway with its deep arch, glass for Antilia and
  /// World One, off-white for the Imperial twins. Symmetrical monuments
  /// are shaded by their volumes, not split down the middle.
  void _paintLandmarkFacades(Canvas canvas, Size size, Color base) {
    final dark = model.darkSky;
    final sw = size.width, sh = size.height;
    Color mat(Color c) => Color.lerp(c, base, dark ? 0.55 : 0.22)!;
    final op = dark ? 0.92 : 0.86;
    final flood = Paint()..color = const Color(0xFFFFC98A).withOpacity(0.14);

    // Towers: fill, a shadow down the east face, a catch-light on top.
    void shaded(Path p, Color c, double from) {
      final b = p.getBounds();
      canvas.drawPath(p, Paint()..color = c.withOpacity(op));
      canvas.save();
      canvas.clipPath(p);
      canvas.drawRect(
          Rect.fromLTRB(b.left + b.width * from, b.top, b.right, b.bottom),
          Paint()..color = const Color(0xFF26305C).withOpacity(0.34));
      canvas.drawRect(Rect.fromLTRB(b.left, b.top, b.right, b.top + 1.6),
          Paint()..color = Colors.white.withOpacity(0.30));
      canvas.drawRect(Rect.fromLTRB(b.left, b.top, b.left + 1.0, b.bottom),
          Paint()..color = Colors.white.withOpacity(dark ? 0.14 : 0.28));
      canvas.restore();
      canvas.drawPath(
          p,
          Paint()
            ..style = PaintingStyle.stroke
            ..strokeWidth = 0.7
            ..color = const Color(0xFF141A33).withOpacity(dark ? 0.30 : 0.42));
    }

    shaded(_antiliaPath!, mat(const Color(0xFFDCE3E8)), 0.70);
    shaded(_supertallPath!, mat(const Color(0xFF6FA3B8)), 0.66);
    for (final p in _twinPaths) {
      shaded(p, mat(const Color(0xFFD8D2C4)), 0.70);
    }

    // Rajabai.
    final cx = sw * 0.834, bw = sw * 0.016;
    final stageTop = sh * 0.882, stageBottom = stageTop + sh * 0.022;
    shaded(_rajabaiPath!, mat(const Color(0xFFC9B48C)), 0.55);
    canvas.drawRect(
        Rect.fromLTRB(cx - bw * 0.66, stageBottom, cx + bw * 0.66,
            stageBottom + 1.2),
        Paint()..color = Colors.black.withOpacity(0.30));
    final lancet = Paint()
      ..color = dark
          ? const Color(0xFFFFD9A0).withOpacity(0.55)
          : const Color(0xFF4A3C36).withOpacity(0.40);
    for (var r = 0; r < 3; r++) {
      final y = stageBottom + sh * 0.012 + r * sh * 0.026;
      for (final s in const [-0.2, 0.2]) {
        final x = cx + bw * s;
        canvas.drawRRect(
            RRect.fromLTRBAndCorners(x - 0.9, y, x + 0.9, y + sh * 0.012,
                topLeft: const Radius.circular(0.9),
                topRight: const Radius.circular(0.9)),
            lancet);
      }
    }
    if (!dark) {
      canvas.drawCircle(_clockPos, _clockR,
          Paint()..color = const Color(0xFFF2EAD8).withOpacity(0.9));
      canvas.drawCircle(
          _clockPos,
          _clockR,
          Paint()
            ..style = PaintingStyle.stroke
            ..strokeWidth = 0.8
            ..color = Colors.black.withOpacity(0.5));
    }

    // Taj Mahal Palace.
    final tx = sw * 0.852, tw = sw * 0.056, tTop = sh * 0.932;
    final tcx = tx + tw / 2, domeR = tw * 0.16;
    canvas.drawPath(_tajPath!, Paint()..color = mat(const Color(0xFFEADFC8)).withOpacity(op));
    if (dark) canvas.drawPath(_tajPath!, flood);
    // Cornice shadow, plinth, and the corner towers a shade deeper.
    canvas.drawRect(Rect.fromLTWH(tx, tTop, tw, 1.4),
        Paint()..color = Colors.black.withOpacity(0.28));
    canvas.drawRect(Rect.fromLTWH(tx, sh - sh * 0.006, tw, sh * 0.006),
        Paint()..color = Colors.black.withOpacity(0.18));
    for (final f in const [0.06, 0.94]) {
      final px = tx + tw * f;
      canvas.drawRect(
          Rect.fromLTRB(px - tw * 0.035, tTop - sh * 0.010, px + tw * 0.035, sh),
          Paint()..color = Colors.black.withOpacity(0.10));
    }
    // Four floors of arched windows between the corner towers.
    final winH = sh * 0.011, winW = tw * 0.040;
    final arch = Paint()
      ..color = dark
          ? const Color(0xFFFFD9A0).withOpacity(0.70)
          : const Color(0xFF4A3C36).withOpacity(0.45);
    for (var r = 0; r < 4; r++) {
      final y = tTop + sh * 0.006 + r * sh * 0.0155;
      for (var c = 0; c < 9; c++) {
        final x = tx + tw * (0.13 + c * 0.0925) - winW / 2;
        canvas.drawRRect(
            RRect.fromLTRBAndCorners(x, y, x + winW, y + winH,
                topLeft: Radius.circular(winW / 2),
                topRight: Radius.circular(winW / 2)),
            arch);
      }
    }
    // The red dome, lit from the upper left like a real sphere, and the
    // small corner domes to match.
    final domeBase = tTop - sh * 0.008;
    final domeShader = _cachedShader('tajDome', 0, size, () {
      return ui.Gradient.radial(
        Offset(tcx - domeR * 0.4, domeBase - domeR * 0.55),
        domeR * 1.5,
        [mat(const Color(0xFFD27A6C)), mat(const Color(0xFF5E2826))],
      );
    });
    canvas.drawPath(_dome(tcx, domeBase, domeR), Paint()..shader = domeShader);
    canvas.drawCircle(Offset(tcx, domeBase - domeR), 1.2,
        Paint()..color = mat(const Color(0xFF5E2826)));
    for (final f in const [0.06, 0.94]) {
      canvas.drawPath(_dome(tx + tw * f, tTop - sh * 0.010, tw * 0.045),
          Paint()..color = mat(const Color(0xFF7A3A36)).withOpacity(op));
    }

    // Gateway of India: basalt, and the deep arch.
    shaded(_gatePath!, mat(const Color(0xFFB9A878)), 0.68);
    if (dark) canvas.drawPath(_gatePath!, flood);
    canvas.drawPath(
        _gatewayArch(size),
        Paint()
          ..color = (dark ? const Color(0xFFFFB866) : Colors.black)
              .withOpacity(dark ? 0.22 : 0.35));
  }

  /// Marine Drive's "Queen's Necklace": a gentle receding arc of sodium
  /// lamps along the shore, each shimmering slightly out of step.
  void _paintNecklace(Canvas canvas, Size size, double t) {
    const amber = Color(0xFFFFC77D);
    final glow = Paint();
    final core = Paint();
    final smear = Paint()
      ..strokeWidth = 1.4
      ..strokeCap = StrokeCap.round;
    const n = 32;
    for (var i = 0; i < n; i++) {
      final f = i / (n - 1);
      final o = Offset(
        size.width * (0.03 + 0.94 * f),
        size.height * (0.982 - 0.012 * math.sin(f * math.pi)),
      );
      final tw = 0.75 + 0.25 * math.sin(t * 0.9 + i * 1.7);
      glow.color = amber.withOpacity(0.10 * tw);
      core.color = amber.withOpacity(0.60 * tw);
      canvas.drawCircle(o, 3.6, glow);
      canvas.drawCircle(o, 1.1, core);
      // Each lamp doubled in the bay below.
      smear.color = amber.withOpacity(0.07 * tw);
      canvas.drawLine(o + const Offset(0, 3), o + Offset(0, 8 + 3 * tw), smear);
    }
  }

  /// Lit windows. Residential towers scatter warm tungsten with the odd
  /// cool LED flat and a blue TV flicker; a few filler towers are office
  /// blocks that light whole floors in cool white and go dark by floor.
  void _paintWindows(
      Canvas canvas, Size size, double t, List<_BuildingSpec> specs,
      {double unlit = 0.45, double scale = 1.0}) {
    final paint = Paint();
    const warm = Color(0xFFFFD98A);
    const cool = Color(0xFFDCE8FF);
    const tv = Color(0xFF8FBCFF);
    final dayGlass = Paint()..color = const Color(0xFF1E2A3A).withOpacity(0.22);
    for (final b in specs) {
      if (b.seed == 9005) continue; // the Taj draws its own arched windows
      final bx = b.xFrac * size.width;
      final bw = b.wFrac * size.width;
      final bh = b.hFrac * size.height;
      final top = size.height - bh;
      // Grid with gaps the same size as the panes, capped to tiny dots so
      // wide buildings still read as distant windows.
      final cellW = bw / (2 * b.cols + 1);
      final cellH = bh / (2 * b.rows + 1);
      final ww = math.min(cellW, 3.5 * scale);
      final wh = math.min(cellH, 4.5 * scale);
      final rnd = math.Random(b.seed);
      // The roll is kept so the per-window sequence below stays the same;
      // the facade kind decides, so the curtain wall and its lighting agree.
      rnd.nextDouble();
      final office = b.kind == 1;
      for (var r = 0; r < b.rows; r++) {
        // Office floors are lit or dark as a unit.
        final floorOn = rnd.nextDouble() < 0.6;
        for (var c = 0; c < b.cols; c++) {
          // Same call order every frame -> stable per-window personality.
          final isUnlit = rnd.nextDouble() < (office ? 0.10 : unlit);
          final onAt = rnd.nextDouble() * 50;
          final bright = 0.30 + rnd.nextDouble() * 0.40;
          final cycle = 90 + rnd.nextDouble() * 150;
          final cyclePhase = rnd.nextDouble() * cycle;
          final kind = rnd.nextDouble();
          final cell = Rect.fromLTWH(bx + cellW * (2 * c + 1),
              top + cellH * (2 * r + 1), ww, wh);
          // By day every pane is dark glass, so the grid still reads.
          if (!model.darkSky) {
            if (!office) canvas.drawRect(cell, dayGlass);
            continue;
          }
          if (isUnlit || (office && !floorOn)) continue;
          // Lights come on one by one over the first minute...
          final fadeIn = ((t - onAt) / 4).clamp(0.0, 1.0);
          if (fadeIn == 0) continue;
          // ...then each window goes dark for a spell, minutes apart,
          // easing over 2s so nothing pops.
          final local = (t + cyclePhase) % cycle;
          final darkStart = cycle * 0.85;
          var onF = 1.0;
          if (local > darkStart) {
            final into = local - darkStart;
            final left = cycle - local;
            onF = into < 2
                ? 1 - into / 2
                : (left < 2 ? 1 - left / 2 : 0.0);
          }
          if (onF == 0) continue;
          final color = office
              ? cool
              : kind < 0.72
                  ? warm
                  : kind < 0.90
                      ? cool
                      : tv;
          var op = bright * fadeIn * onF;
          if (!office && kind >= 0.90) {
            // TV flicker: lazy pseudo-noise from two incommensurate sines.
            op *= 0.55 +
                0.45 * math.sin(t * 5.3 + cyclePhase) * math.sin(t * 1.7 + onAt);
          }
          paint.color = color.withOpacity(op.clamp(0.0, 1.0));
          canvas.drawRect(
            Rect.fromLTWH(bx + cellW * (2 * c + 1), top + cellH * (2 * r + 1),
                ww, wh),
            paint,
          );
        }
      }
    }
  }

  void _paintWeatherRain(Canvas canvas, Size size, double t,
      {bool light = false}) {
    final paint = Paint()
      ..strokeWidth = 1.2
      ..strokeCap = StrokeCap.round;
    final total = size.height + 60;
    var i = 0;
    for (final d in _rainDrops) {
      // Light drizzle (monsoon fallback) uses every other drop.
      i++;
      if (light && i.isOdd) continue;
      final y = (d.phase * total + t * d.speed) % total - 40;
      final x = d.xFrac * size.width;
      paint.color = Colors.white.withOpacity(d.op);
      canvas.drawLine(Offset(x, y), Offset(x + 3.5, y + d.len), paint);
    }
  }

  void _paintWeatherSnow(Canvas canvas, Size size, double t) {
    final paint = Paint();
    final total = size.height + 20;
    for (final f in _snowFlakes) {
      final y = (f.phase * total + t * f.speed) % total - 10;
      final x = f.xFrac * size.width +
          math.sin(t * f.swayFreq + f.phase * 7) * f.sway;
      paint.color = Colors.white.withOpacity(f.op);
      canvas.drawCircle(Offset(x, y), f.r, paint);
    }
  }

  void _paintCloudRainBursts(Canvas canvas, Size size, double t) {
    const dur = 6.0, fallH = 200.0;
    final bursts = SkyEvents.instance.rainBursts;
    bursts.removeWhere((b) => t - b.startT > dur);
    final paint = Paint()
      ..strokeWidth = 1.1
      ..strokeCap = StrokeCap.round;
    for (final b in bursts) {
      final age = t - b.startT;
      final fade = math.min(math.min(age / 0.5, (dur - age) / 1.0), 1.0);
      final rnd = math.Random(b.startT.toInt() * 131 + 1);
      for (var i = 0; i < 20; i++) {
        final dx = (rnd.nextDouble() - 0.5) * 280;
        final phase = rnd.nextDouble();
        final speed = 150 + rnd.nextDouble() * 90;
        final fall = (age * speed + phase * fallH) % fallH;
        final x = b.x + dx;
        final y = b.y + fall;
        final nearGround = fall / fallH;
        paint.color = Colors.white
            .withOpacity(0.30 * fade * (1 - nearGround * 0.6));
        canvas.drawLine(Offset(x, y), Offset(x + 1.5, y + 11), paint);
        // A tiny splash tick as each drop reaches the bottom of its fall.
        if (nearGround > 0.92) {
          paint.color = Colors.white.withOpacity(0.20 * fade);
          canvas.drawLine(Offset(x - 2, b.y + fallH + 12),
              Offset(x + 3, b.y + fallH + 12), paint);
        }
      }
    }
  }

  // ---------------------------------------------------------- atmosphere

  void _paintMist(Canvas canvas, Size size, double t) {
    final dim = model.darkSky ? 0.6 : 1.0;
    final fogBoost = (weather?.foggy ?? false) ? 2.2 : 1.0;
    for (var k = 0; k < 2; k++) {
      final baseY = size.height * (0.90 + 0.05 * k);
      final amp = 10.0 + 6 * k;
      final shift = t * (k == 0 ? 4.0 : -3.0);
      double topAt(double x) =>
          baseY + amp * math.sin((x + shift) * 0.006 + k * 2);
      final path = Path()..moveTo(0, topAt(0));
      const n = 24;
      for (var i = 1; i <= n; i++) {
        final x = size.width * i / n;
        path.lineTo(x, topAt(x));
      }
      path.lineTo(size.width, size.height);
      path.lineTo(0, size.height);
      path.close();
      final op = (0.10 * (k == 0 ? 1.0 : 1.3) * dim * fogBoost)
          .clamp(0.0, 0.35);
      // The mist gradient doesn't depend on time at all — one shader per
      // size (theme/weather changes replace the painter and its cache).
      final shader = _cachedShader('mist$k', 0, size, () {
        return LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [Colors.white.withOpacity(0), Colors.white.withOpacity(op)],
        ).createShader(Rect.fromLTWH(
            0, baseY - amp, size.width, size.height - baseY + amp));
      });
      canvas.drawPath(path, Paint()..shader = shader);
    }
  }

  /// Daytime pigeons bursting off a random rooftop every ~33s, scattering
  /// up and out before fading — the kabutar-khana moment.
  void _paintPigeons(Canvas canvas, Size size, double t) {
    if (model.darkSky) return;
    const period = 33.0, dur = 3.2;
    final local = t % period;
    if (local >= dur) return;
    final rnd = math.Random((t ~/ period) * 911 + 23);
    // Only roofs beside the phone, never the hidden centre run.
    final b = _visibleRoofs[rnd.nextInt(_visibleRoofs.length)];
    final origin = Offset(
        (b.xFrac + b.wFrac / 2) * size.width, size.height * (1 - b.hFrac));
    final p = local / dur;
    final fade = math.min(1.0, (1 - p) / 0.3);
    final paint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.2
      ..strokeCap = StrokeCap.round
      ..color = const Color(0xFF1B2A4A).withOpacity(0.40 * fade);
    for (var i = 0; i < 6; i++) {
      final a = math.pi * (0.20 + 0.60 * rnd.nextDouble());
      final sp = 55 + rnd.nextDouble() * 45;
      final side = i.isEven ? 1.0 : -1.0;
      final pos = origin +
          Offset(math.cos(a) * side, -math.sin(a)) * (sp * p);
      final flap = math.sin(t * 14 + i * 2.1) * 2.2;
      final bird = Path()
        ..moveTo(pos.dx - 3.5, pos.dy)
        ..quadraticBezierTo(
            pos.dx - 1.7, pos.dy - 2.5 - flap, pos.dx, pos.dy)
        ..quadraticBezierTo(
            pos.dx + 1.7, pos.dy - 2.5 - flap, pos.dx + 3.5, pos.dy);
      canvas.drawPath(bird, paint);
    }
  }

  /// Sewri flamingos: a pink V-formation crossing low toward the sea at
  /// dawn (5:45-7:15 local, day palettes only).
  void _paintFlamingos(Canvas canvas, Size size, double t, DateTime now) {
    if (model.darkSky) return;
    final mins = now.hour * 60 + now.minute;
    if (mins < 345 || mins > 435) return;
    const period = 65.0, crossing = 30.0;
    final local = t % period;
    if (local >= crossing) return;
    final rnd = math.Random((t ~/ period) * 3301 + 31);
    final yBase = size.height * (0.50 + rnd.nextDouble() * 0.18);
    final head = size.width + 60 - (size.width + 160) * (local / crossing);
    final stroke = Paint()
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round
      ..color = const Color(0xFFE58AA0).withOpacity(0.60);
    for (var i = 0; i < 7; i++) {
      final row = (i + 1) ~/ 2;
      final side = i.isEven ? 1.0 : -1.0;
      final p = Offset(head + row * 26,
          yBase + side * row * 9 + math.sin(t * 0.9 + i) * 3);
      // Flamingos fly stretched flat: neck-body-legs as one long line,
      // wings flapping above it.
      stroke.strokeWidth = 1.4;
      canvas.drawLine(
          p + const Offset(-9, 0), p + const Offset(9, 1.5), stroke);
      final flap = math.sin(t * 7 + i * 1.1) * 4;
      stroke.strokeWidth = 1.6;
      final wing = Path()
        ..moveTo(p.dx - 2, p.dy)
        ..quadraticBezierTo(p.dx, p.dy - 5 - flap, p.dx + 3, p.dy - 1);
      canvas.drawPath(wing, stroke);
    }
  }

  /// Real-thunderstorm lightning: every ~16s a double flash brightens the
  /// whole sky while a seeded jagged bolt drops toward the skyline.
  void _paintLightning(Canvas canvas, Size size, double t) {
    const period = 16.0, dur = 0.55;
    final local = t % period;
    if (local >= dur) return;
    final p = local / dur;
    double spike(double c, double w) =>
        math.max(0, 1 - ((p - c) / w).abs());
    final env = math.max(spike(0.10, 0.10), 0.6 * spike(0.48, 0.16));
    canvas.drawRect(Offset.zero & size,
        Paint()..color = Colors.white.withOpacity(0.15 * env));
    if (p < 0.30) {
      final rnd = math.Random((t ~/ period) * 2477 + 19);
      var pos = Offset(size.width * (0.30 + rnd.nextDouble() * 0.50),
          size.height * 0.16);
      final bolt = Path()..moveTo(pos.dx, pos.dy);
      while (pos.dy < size.height * 0.80) {
        pos = Offset(pos.dx + (rnd.nextDouble() - 0.5) * 44,
            pos.dy + size.height * (0.05 + rnd.nextDouble() * 0.06));
        bolt.lineTo(pos.dx, pos.dy);
      }
      canvas.drawPath(
          bolt,
          Paint()
            ..style = PaintingStyle.stroke
            ..strokeWidth = 5.5
            ..color = const Color(0xFFBFD9FF).withOpacity(0.22 * env));
      canvas.drawPath(
          bolt,
          Paint()
            ..style = PaintingStyle.stroke
            ..strokeWidth = 2.0
            ..color = Colors.white.withOpacity(0.80 * env));
    }
  }

  /// Tap-the-sea ripples: three staggered rings expanding as flattened
  /// ellipses, like disturbing calm water seen at a shallow angle.
  void _paintRipples(Canvas canvas, Size size, double t) {
    const dur = 2.6;
    final ripples = SkyEvents.instance.ripples;
    ripples.removeWhere((r) => t - r.startT > dur);
    final paint = Paint()..style = PaintingStyle.stroke;
    for (final rp in ripples) {
      for (var k = 0; k < 3; k++) {
        final p = ((t - rp.startT) - k * 0.30) / (dur - k * 0.30);
        if (p < 0 || p > 1) continue;
        final eased = 1 - (1 - p) * (1 - p);
        paint
          ..strokeWidth = 1.6 * (1 - p) + 0.4
          ..color = Colors.white.withOpacity(0.35 * (1 - p));
        canvas.save();
        canvas.translate(rp.origin.dx, rp.origin.dy);
        canvas.scale(1, 0.32);
        canvas.drawCircle(Offset.zero, 6 + 55 * eased, paint);
        canvas.restore();
      }
    }
  }

  void _paintMotes(Canvas canvas, Size size, double t) {
    final color =
        model.darkSky ? const Color(0xFFCFF6FF) : const Color(0xFFFFF3D6);
    final glow = Paint();
    final core = Paint();
    for (final m in _motes) {
      // Rises from just below the bottom edge and wraps around.
      final yFrac = 1.1 - ((t * m.rise + m.phase) % 1.25);
      if (yFrac < -0.05) continue;
      final x = m.xFrac * size.width +
          math.sin(t * m.wobbleFreq + m.phase * 6) * m.wobble;
      final o = Offset(x, yFrac * size.height);
      final tw = 0.30 + 0.30 * (0.5 + 0.5 * math.sin(t * 1.3 + m.phase * 9));
      glow.color = color.withOpacity(tw * 0.25);
      core.color = color.withOpacity(tw);
      canvas.drawCircle(o, m.r * 3, glow);
      canvas.drawCircle(o, m.r, core);
    }
  }

  @override
  bool shouldRepaint(_AmbientPainter oldDelegate) =>
      oldDelegate.model != model || oldDelegate.weather != weather;
}

class _CachedShader {
  const _CachedShader(this.bucket, this.size, this.shader);
  final int bucket;
  final Size size;
  final Shader shader;
}
