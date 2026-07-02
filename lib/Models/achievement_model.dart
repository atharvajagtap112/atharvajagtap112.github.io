import 'dart:ui';

class AchievementModel {
  final String title;
  final String date;
  final String description;
  final Color color;
  final String? prize;

  AchievementModel({
    required this.title,
    required this.date,
    required this.description,
    required this.color,
    this.prize,
  });
}
