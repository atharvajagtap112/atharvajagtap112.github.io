import 'package:flutter/material.dart';
import 'package:portfolio/Models/javaFullStackProjectModel.dart';
import 'package:portfolio/const/data.dart';
import 'package:portfolio/widgets/project_card.dart';

class JavaprojectScreen extends StatelessWidget {
  const JavaprojectScreen({super.key});

  List<ProjectLink> _links(JavaFullStackProjectModel p) {
    final bothSame = p.gitHubRepoFrontEnd.isNotEmpty &&
        p.gitHubRepoFrontEnd == p.gitHubRepoBackEnd;
    final bothDifferent = p.gitHubRepoFrontEnd.isNotEmpty &&
        p.gitHubRepoBackEnd.isNotEmpty &&
        p.gitHubRepoFrontEnd != p.gitHubRepoBackEnd;

    return [
      if (bothSame) ProjectLink('Code', Icons.code_rounded, p.gitHubRepoFrontEnd),
      if (bothDifferent) ...[
        ProjectLink('Frontend', Icons.web_rounded, p.gitHubRepoFrontEnd),
        ProjectLink('Backend', Icons.dns_rounded, p.gitHubRepoBackEnd),
      ],
      if (p.deploymentLink.isNotEmpty)
        ProjectLink('Live Demo', Icons.open_in_new_rounded, p.deploymentLink),
      if (p.videoLink.isNotEmpty)
        ProjectLink('Watch', Icons.play_circle_outline_rounded, p.videoLink),
    ];
  }

  @override
  Widget build(BuildContext context) {
    final projects = Data.javaProjects;
    return ProjectListScaffold(
      children: [
        for (int i = 0; i < projects.length; i++)
          ProjectCard(
            index: i,
            title: projects[i].title,
            accent: projects[i].color,
            techStack: projects[i].techStack,
            description: projects[i].description,
            bulletPoints: projects[i].bulletPoints,
            links: _links(projects[i]),
          ),
      ],
    );
  }
}
