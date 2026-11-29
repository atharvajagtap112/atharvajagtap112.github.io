import 'package:flutter/material.dart';
import 'package:portfolio/Models/project_model.dart';
import 'package:portfolio/const/data.dart';
import 'package:portfolio/widgets/project_card.dart';

class ProjectsScreen extends StatelessWidget {
  const ProjectsScreen({super.key});

  static const _flutterBlue = Color(0xFF13B9FD);

  List<ProjectLink> _links(ProjectModel p) => [
        if (p.gitHubRepo.isNotEmpty)
          ProjectLink('Code', Icons.code_rounded, p.gitHubRepo),
        if (p.videoLink.isNotEmpty)
          ProjectLink('Watch', Icons.play_circle_outline_rounded, p.videoLink),
      ];

  @override
  Widget build(BuildContext context) {
    final projects = Data.projects;
    return ProjectListScaffold(
      children: [
        for (int i = 0; i < projects.length; i++)
          ProjectCard(
            index: i,
            title: projects[i].title,
            accent: _flutterBlue,
            techStack: projects[i].techStack,
            description: projects[i].description,
            bulletPoints: projects[i].bulletPoints,
            links: _links(projects[i]),
          ),
      ],
    );
  }
}
