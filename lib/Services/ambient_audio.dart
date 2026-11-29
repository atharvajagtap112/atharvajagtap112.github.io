/// Synthesized city ambience (sea waves + distant traffic hum) built on the
/// browser's Web Audio API — no audio assets, nothing to download. On
/// non-web platforms this resolves to a silent stub.
export 'ambient_audio_stub.dart'
    if (dart.library.js_interop) 'ambient_audio_web.dart';
