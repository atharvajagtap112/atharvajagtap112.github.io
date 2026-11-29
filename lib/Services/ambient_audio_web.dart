import 'dart:js_interop';
import 'dart:math' as math;
import 'dart:typed_data';

// Minimal hand-rolled Web Audio bindings — dart:web_audio is gone from
// current SDKs and this is the whole surface we need.
@JS('AudioContext')
extension type _Ctx._(JSObject _) implements JSObject {
  external factory _Ctx();
  external _Node get destination;
  external double get currentTime;
  external double get sampleRate;
  external _GainNode createGain();
  external _SrcNode createBufferSource();
  external _FilterNode createBiquadFilter();
  external _OscNode createOscillator();
  external _Buf createBuffer(
      int numberOfChannels, int length, num sampleRate);
  external void resume();
}

extension type _Node._(JSObject _) implements JSObject {
  // JS connect() accepts an AudioNode or an AudioParam.
  external void connect(JSObject destination);
}

extension type _GainNode._(JSObject _) implements _Node {
  external _Param get gain;
}

extension type _SrcNode._(JSObject _) implements _Node {
  external set buffer(_Buf b);
  external set loop(bool v);
  external void start([num when]);
}

extension type _FilterNode._(JSObject _) implements _Node {
  external set type(String t);
  external _Param get frequency;
}

extension type _OscNode._(JSObject _) implements _Node {
  external _Param get frequency;
  external void start([num when]);
}

extension type _Param._(JSObject _) implements JSObject {
  external set value(num v);
  external void setTargetAtTime(num target, num startTime, num timeConstant);
}

extension type _Buf._(JSObject _) implements JSObject {
  external void copyToChannel(JSFloat32Array source, int channelNumber);
}

/// Web ambience, fully synthesized: looped brown noise split into a
/// low-passed "sea" layer whose loudness swells on a very slow LFO, plus a
/// deeper, quieter "distant traffic" hum. No audio assets. The graph is
/// built once on first enable; after that toggling only fades the master
/// gain, so it's cheap and click-free.
class AmbientAudio {
  static _Ctx? _ctx;
  static _GainNode? _master;
  static bool _on = false;

  static bool get supported => true;
  static bool get enabled => _on;

  static bool toggle() {
    _on = !_on;
    try {
      _on ? _start() : _fadeOut();
    } catch (_) {
      // Autoplay policy or missing API: stay silently off.
      _on = false;
    }
    return _on;
  }

  static void _start() {
    final ctx = _ctx ??= _Ctx();
    ctx.resume();
    if (_master != null) {
      _master!.gain.setTargetAtTime(1.0, ctx.currentTime, 0.8);
      return;
    }
    final master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    master.gain.setTargetAtTime(1.0, ctx.currentTime, 0.8);
    _master = master;

    // 2s of looped brown noise feeds every layer.
    final rate = ctx.sampleRate.toInt();
    final data = Float32List(rate * 2);
    final rnd = math.Random(7);
    var brown = 0.0;
    for (var i = 0; i < data.length; i++) {
      brown = (brown + (rnd.nextDouble() * 2 - 1) * 0.02).clamp(-1.0, 1.0);
      data[i] = brown;
    }
    final buf = ctx.createBuffer(1, data.length, rate);
    buf.copyToChannel(data.toJS, 0);

    _GainNode layer(num cutoff, num gain) {
      final src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      final filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = cutoff;
      final g = ctx.createGain();
      g.gain.value = gain;
      src.connect(filter);
      filter.connect(g);
      g.connect(master);
      src.start(0);
      return g;
    }

    final sea = layer(420, 0.12);
    layer(110, 0.05); // distant city hum

    // Slow swell on the sea layer, like sets of waves rolling in.
    final lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    final lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.07;
    lfo.connect(lfoGain);
    lfoGain.connect(sea.gain);
    lfo.start(0);
  }

  static void _fadeOut() {
    final ctx = _ctx;
    if (ctx == null || _master == null) return;
    _master!.gain.setTargetAtTime(0, ctx.currentTime, 0.5);
  }
}
