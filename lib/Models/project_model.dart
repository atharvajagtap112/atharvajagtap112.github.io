// First, let's modify the ProjectModel to include bullet points
import 'dart:ui';

class ProjectModel {
  final String title;
  final List<String> techStack;
  final String gitHubRepo;
      
  final String description;
  final List<String> bulletPoints; // Added this
  final String videoLink;
  final String imageUrl;
  final String duration;
  final Color color; // Added for consistent styling with Education

  ProjectModel({
    required this.title,
    required this.techStack,
    required this.gitHubRepo,
    required this.description,
    required this.bulletPoints, // New field
    required this.videoLink,
    required this.imageUrl,
    required this.duration,
    this.color = const Color(0xFF2D3436), // Default color
  });
}

