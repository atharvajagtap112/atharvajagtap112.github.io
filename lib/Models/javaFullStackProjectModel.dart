
import 'dart:ui';

class JavaFullStackProjectModel {
  final String title;
  final List<String> techStack;
  final String gitHubRepoFrontEnd;
  final String gitHubRepoBackEnd;
  final String description;
  final String deploymentLink;
  final List<String> bulletPoints; // Added this
  final String videoLink;
 
 
  final Color color; // Added for consistent styling with Education

  JavaFullStackProjectModel({
    required this.title,
    required this.techStack,
   
    required this.gitHubRepoFrontEnd,
    required this.gitHubRepoBackEnd,
    required this.deploymentLink,
    required this.description,
    required this.bulletPoints, // New field
    required this.videoLink,
   
  
    this.color = const Color(0xFF2D3436), // Default color
  });
}

