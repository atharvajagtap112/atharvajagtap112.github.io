class AchievementModel {
  /// The event itself — "InnovateX Hackathon", not "Winner, InnovateX Hackathon".
  /// Placement lives in [rank] so the UI can lead with it.
  final String title;
  final String date;
  final String description;

  /// 1, 2, 3… Drives the accent colour; null renders as an unplaced entry.
  final int? rank;

  /// Host or organiser, e.g. "Google Developer Groups".
  final String? org;

  /// What was actually built. Two events can share one — that repetition is
  /// the point, so the tile shows it rather than burying it in [description].
  final String? project;

  /// Bare value — "₹25,000", never "Prize: ₹25,000". Callers add their own label.
  final String? prize;

  const AchievementModel({
    required this.title,
    required this.date,
    required this.description,
    this.rank,
    this.org,
    this.project,
    this.prize,
  });
}
