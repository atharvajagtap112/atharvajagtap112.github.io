/// Non-web platforms: ambience unavailable, toggle is a no-op.
class AmbientAudio {
  static bool get supported => false;
  static bool get enabled => false;
  static bool toggle() => false;
}
