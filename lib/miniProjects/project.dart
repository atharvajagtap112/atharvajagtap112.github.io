import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:lottie/lottie.dart';
import 'package:portfolio/Providers/current_state.dart';
import 'package:portfolio/animation_widgets.dart/backround_animation.dart';
import 'package:portfolio/const/data.dart';
import 'package:portfolio/Models/project_model.dart';
import 'package:portfolio/widgets/background_beam_explosion.dart';
import 'package:url_launcher/url_launcher.dart';

class ProjectsScreen extends StatefulWidget {
  const ProjectsScreen({super.key});

  @override
  State<ProjectsScreen> createState() => _ProjectsScreenState();
}

class _ProjectsScreenState extends State<ProjectsScreen> {
  final List<ProjectModel> projects = Data.projects;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFF090E1A), // Darker background
      body: Stack(
        children: [
          // Top animation with reduced visibility
          Positioned(
            top:-95,
           right: -55,
         
            child: Opacity(
              opacity: 0.8, // Much more subtle
              child: SizedBox(
                height :500,
                width: 500,
                child: Lottie.asset(
                  'assets/animations/code_animation.json',
                  fit: BoxFit.cover,
                ),
              ),
            ),
          ),
          SingleChildScrollView(
            child: Column(
              children: [
                const SizedBox(height: 100), // Reduced top spacing
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 17.0), // Increased padding
                  child: ListView.builder(
                    physics: const NeverScrollableScrollPhysics(),
                    shrinkWrap: true,
                    itemCount: projects.length,
                    itemBuilder: (context, index) => Padding(
                      padding: const EdgeInsets.only(bottom: 22.0), // Increased spacing
                      child:   ProjectCard(project: projects[index]),
                    ),
                  ),
                ),
                const SizedBox(height: 32),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class ProjectCard extends StatefulWidget {
  final ProjectModel project;

  const ProjectCard({super.key, required this.project});

  @override
  State<ProjectCard> createState() => _ProjectCardState();
}

class _ProjectCardState extends State<ProjectCard> with SingleTickerProviderStateMixin {
  late AnimationController _controller;
  late Animation<double> _scaleAnimation;
  bool isHovered = false;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      duration: const Duration(milliseconds: 200),
      vsync: this,
    );
    _scaleAnimation = Tween<double>(begin: 1, end: 1.01).animate( // Even subtler scale
      CurvedAnimation(parent: _controller, curve: Curves.easeInOut),
    );
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return MouseRegion(
      onEnter: (_) {
        setState(() => isHovered = true);
        _controller.forward();
      },
      onExit: (_) {
        setState(() => isHovered = false);
        _controller.reverse();
      },
      child: ScaleTransition(
        scale: _scaleAnimation,
        child: Container(
          margin: const EdgeInsets.symmetric(vertical: 8),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(20),
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [
                const Color.fromARGB(255, 0, 0, 0),
                const Color.fromARGB(255, 36, 57, 105),
              ],
            ),
            border: Border.all(
              color: Colors.white.withOpacity(0.05),
              width: 1,
            ),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withOpacity(0.2),
                blurRadius: isHovered ? 15 : 10,
                spreadRadius: isHovered ? -2 : -4,
              ),
            ],
          ),
          child: Stack(
            children: [
              // Background animation with very low opacity
              Positioned.fill(
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(20),
                  child:  Opacity(
                    opacity: 1, // Very subtle background
                    child: BackgroundBeamsWithCollision(),
                  ),
                ),
              ),
              Theme(
                data: Theme.of(context).copyWith(dividerColor: Colors.transparent,  unselectedWidgetColor: Colors.white.withOpacity(0.7), // Color when not expanded
                  iconTheme: IconThemeData(
                    color: Colors.white.withOpacity(0.7), // Color when expanded
                  ),),
                
                child: ExpansionTile(
                  //iconColor: Colors.white,
                   collapsedIconColor: Colors.white.withOpacity(0.7), // Color when collapsed
                  iconColor: Colors.white.withOpacity(0.7), // Color when expanded
                  tilePadding: const EdgeInsets.symmetric(vertical: 10 , horizontal: 10), // More padding
                  childrenPadding: const EdgeInsets.fromLTRB(24, 0, 24, 24),
                  title: Text(
                    widget.project.title,
                    style: GoogleFonts.poppins(
                      fontWeight: FontWeight.bold,
                      fontSize: 21, // Larger title
                      color: Colors.white,
                      letterSpacing: -0.3,
                    ),
                  ),
                  subtitle: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const SizedBox(height: 16),
                      Wrap(
                        spacing: 8,
                        runSpacing: 8,
                        children: widget.project.techStack.map((tech) => Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                          decoration: BoxDecoration(
                            color: Colors.white.withOpacity(0.1),
                            borderRadius: BorderRadius.circular(20),
                            border: Border.all(
                              color: Colors.white.withOpacity(0.1),
                            ),
                          ),
                          child: Text(
                            tech,
                            style: GoogleFonts.poppins(
                              fontSize: 12,
                              color: Colors.white.withOpacity(0.9),
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                        )).toList(),
                      ),
                      const SizedBox(height: 16),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.end,
                        children: [
                          if(widget.project.videoLink.isNotEmpty)
                            IconButton(
                              icon: Icon(
                                Icons.videocam_outlined,
                                color: Colors.white,
                                size: 30,
                              ),
                              onPressed: () {
                                launchUrl(Uri.parse(widget.project.videoLink));
                              },
                            ),
                          const SizedBox(width: 20),
                          GestureDetector(
                            onTap: () => launchUrl(Uri.parse(widget.project.gitHubRepo)),
                            child: SvgPicture.asset(
                              "assets/icons/github.svg",
                              height: 28,
                              color: Colors.white,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                  children: [
                    ...widget.project.bulletPoints.map((bullet) => Padding(
                      padding: const EdgeInsets.only(bottom: 16, left: 8),
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Container(
                            margin: const EdgeInsets.only(top: 8),
                            width: 4,
                            height: 4,
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              color: Colors.white.withOpacity(0.5),
                            ),
                          ),
                          const SizedBox(width: 16),
                          Expanded(
                            child: Text(
                              bullet,
                              style: GoogleFonts.poppins(
                                fontSize: 14,
                                height: 1.6,
                                color: Colors.white.withOpacity(0.7),
                                letterSpacing: 0.1,
                              ),
                            ),
                          ),
                        ],
                      ),
                    )).toList(),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}