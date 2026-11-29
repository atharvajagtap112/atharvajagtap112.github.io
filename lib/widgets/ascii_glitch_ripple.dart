import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';

/// Text that ripples into ASCII noise from wherever it is touched.
///
/// A port of VengeanceUI's `ascii-glitch-ripple`. Pointing at a character
/// spawns a wave there; each frame the wave's radius grows and only its ~3
/// character wide leading edge is scrambled, so a ring of noise travels
/// outward through the word and the interior settles back to the real text.
/// Waves stack, and the widget stops ticking once the last one expires.
///
/// The original's glyph set, unchanged. Most display faces have no box-drawing
/// or block-element glyphs, so whatever style this renders under needs a
/// fallback family that does — see `fontFamilyFallback` at the call site, or
/// the blocks come out as tofu.
const String kAsciiRippleChars =
    r'.,·-─~+:;=*π""┐┌┘┴┬╗╔╝╚╬╠╣╩╦║░▒▓█▄▀▌▐■!?&#$@0123456789*';

class AsciiGlitchRipple extends StatefulWidget {
  const AsciiGlitchRipple({
    super.key,
    required this.text,
    this.duration = const Duration(milliseconds: 1000),
    this.chars = kAsciiRippleChars,
    this.spread = 1.0,
    this.preserveSpaces = true,
    this.onTap,
    this.onHoverChange,
  });

  final String text;

  /// How long one wave lives.
  final Duration duration;

  /// Glyphs cycled through at the wave's edge.
  final String chars;

  /// Larger values make the wave travel slower, so it reads wider.
  final double spread;

  final bool preserveSpaces;

  /// Fires on tap, which also spawns a wave at the touch point — the effect is
  /// otherwise invisible on touch devices, which have no hover.
  final VoidCallback? onTap;

  final ValueChanged<bool>? onHoverChange;

  @override
  State<AsciiGlitchRipple> createState() => _AsciiGlitchRippleState();
}

class _Wave {
  _Wave(this.startPos, this.startMs);
  final int startPos;
  final int startMs;
}

class _AsciiGlitchRippleState extends State<AsciiGlitchRipple>
    with SingleTickerProviderStateMixin {
  // Tuning from the original component.
  static const double _waveThresh = 3;
  static const int _charMult = 3;
  static const int _animStep = 40; // ms per glyph cycle
  static const int _waveBuf = 5;

  // ponytail: hard cap instead of dedupe bookkeeping — a fast drag across a
  // long word can otherwise queue a wave per frame.
  static const int _maxWaves = 12;

  late final Ticker _ticker;
  final List<_Wave> _waves = [];
  late String _display = widget.text;
  int _lastPos = -1;

  Size? _cachedSize;
  String? _cacheKey;

  @override
  void initState() {
    super.initState();
    _ticker = createTicker(_tick);
  }

  @override
  void didUpdateWidget(AsciiGlitchRipple old) {
    super.didUpdateWidget(old);
    if (old.text != widget.text) {
      _waves.clear();
      if (_ticker.isActive) _ticker.stop();
      _display = widget.text;
    }
  }

  @override
  void dispose() {
    _ticker.dispose();
    super.dispose();
  }

  void _tick(Duration _) {
    final now = DateTime.now().millisecondsSinceEpoch;
    final durMs = widget.duration.inMilliseconds;
    _waves.removeWhere((w) => now - w.startMs >= durMs);

    if (_waves.isEmpty) {
      _ticker.stop();
      setState(() => _display = widget.text);
      return;
    }
    setState(() => _display = _scramble(now, durMs));
  }

  String _scramble(int now, int durMs) {
    final orig = widget.text;
    final chars = widget.chars;
    final buf = StringBuffer();

    for (var i = 0; i < orig.length; i++) {
      final ch = orig[i];
      if (widget.preserveSpaces && ch == ' ') {
        buf.write(' ');
        continue;
      }

      var shouldAnim = false;
      var result = ch;

      for (final w in _waves) {
        final age = now - w.startMs;
        final prog = math.min(age / durMs, 1.0);
        final dist = (i - w.startPos).abs().toDouble();
        final maxDist =
            math.max(w.startPos, orig.length - w.startPos - 1).toDouble();
        final rad = (prog * (maxDist + _waveBuf)) / widget.spread;

        if (dist <= rad) {
          shouldAnim = true;
          final intens = math.max(0.0, rad - dist);
          // Only the leading edge scrambles; the interior has already passed.
          if (intens > 0 && intens <= _waveThresh) {
            final idx =
                (dist.toInt() * _charMult + (age ~/ _animStep)) % chars.length;
            result = chars[idx];
          }
        }
      }

      buf.write(shouldAnim ? result : ch);
    }
    return buf.toString();
  }

  /// [force] mirrors the original's split: `mouseenter` always starts a wave,
  /// `mousemove` only starts one when the cursor crosses into a new character.
  void _spawn(double localX, double width, {required bool force}) {
    final len = widget.text.length;
    if (len == 0 || width <= 0) return;

    final pos = ((localX / width) * len).round().clamp(0, len - 1);
    if (!force && pos == _lastPos) return;
    _lastPos = pos;

    if (_waves.length >= _maxWaves) _waves.removeAt(0);
    _waves.add(_Wave(pos, DateTime.now().millisecondsSinceEpoch));
    if (!_ticker.isActive) _ticker.start();
  }

  /// Width of the *real* text, cached against the style properties that
  /// actually affect metrics. build() re-runs on every frame of a ripple, and
  /// an ancestor AnimatedDefaultTextStyle hands it a slightly different style
  /// each time — re-measuring per frame let the locked width drift, which
  /// reflowed the whole Wrap mid-hover. Colour is deliberately not in the key.
  Size _lockedSize(TextStyle style) {
    final key = '${widget.text}|${style.fontFamily}|${style.fontSize}'
        '|${style.fontWeight}|${style.letterSpacing}|${style.height}'
        '|${style.fontFamilyFallback?.join(",")}';
    final cached = _cachedSize;
    if (cached != null && key == _cacheKey) return cached;

    final painter = TextPainter(
      text: TextSpan(text: widget.text, style: style),
      textDirection: Directionality.of(context),
      maxLines: 1,
    )..layout();
    final size = painter.size;
    painter.dispose();

    _cacheKey = key;
    _cachedSize = size;
    return size;
  }

  @override
  Widget build(BuildContext context) {
    final style = DefaultTextStyle.of(context).style;
    final size = _lockedSize(style);

    return MouseRegion(
      cursor: SystemMouseCursors.click,
      onEnter: (e) {
        widget.onHoverChange?.call(true);
        _spawn(e.localPosition.dx, size.width, force: true);
      },
      onHover: (e) => _spawn(e.localPosition.dx, size.width, force: false),
      onExit: (_) {
        widget.onHoverChange?.call(false);
        _lastPos = -1;
      },
      child: GestureDetector(
        onTapDown: (d) => _spawn(d.localPosition.dx, size.width, force: true),
        onTap: widget.onTap,
        // Both axes are pinned. Height matters as much as width: this sits in
        // a Wrap inside a scroll view, so an unbounded OverflowBox resolves to
        // an infinite height and takes the whole render tree down with it.
        child: SizedBox.fromSize(
          size: size,
          // The box stays locked so layout never moves, but the glyphs inside
          // are free to spill past it — the browser original sets `width` and
          // leaves overflow visible, and block glyphs like █▓▒ are far wider
          // than the letters they replace. Clipping them ate characters.
          child: OverflowBox(
            alignment: Alignment.centerLeft,
            minWidth: 0,
            maxWidth: double.infinity,
            minHeight: 0,
            maxHeight: size.height,
            child: Text(_display, maxLines: 1, softWrap: false),
          ),
        ),
      ),
    );
  }
}
