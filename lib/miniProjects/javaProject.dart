import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:portfolio/Models/javaFullStackProjectModel.dart';
import 'package:portfolio/Providers/current_state.dart';
import 'package:portfolio/const/data.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
import 'dart:ui';
import 'dart:math' as math;

class JavaprojectScreen extends StatefulWidget {
  const JavaprojectScreen({super.key});

  @override
  State<JavaprojectScreen> createState() => _JavaprojectScreenState();
}

class _JavaprojectScreenState extends State<JavaprojectScreen>
    with TickerProviderStateMixin {
  late AnimationController _animationController;
  late Animation<double> _fadeAnimation;
  late Animation<Offset> _slideAnimation;
  
  // For tracking expanded states and selected projects
  final Map<int, bool> _expandedStates = {};
  int _selectedProjectIndex = -1;
  
  // Scroll controller for main ListView
  late ScrollController _scrollController;
  
  // For parallax effect
  double _scrollOffset = 0;

  @override
  void initState() {
    super.initState();
    _animationController = AnimationController(
      duration: const Duration(milliseconds: 1000),
      vsync: this,
    );
    
    _fadeAnimation = Tween<double>(
      begin: 0.0,
      end: 1.0,
    ).animate(CurvedAnimation(
      parent: _animationController,
      curve: Curves.easeInOut,
    ));

    _slideAnimation = Tween<Offset>(
      begin: const Offset(0, 0.3),
      end: Offset.zero,
    ).animate(CurvedAnimation(
      parent: _animationController,
      curve: Curves.easeOutCubic,
    ));
    
    _scrollController = ScrollController()
      ..addListener(() {
        setState(() {
          _scrollOffset = _scrollController.offset;
        });
      });
    
    _animationController.forward();
    
    // Initialize expanded states
    for (int i = 0; i < Data.javaProjects.length; i++) {
      _expandedStates[i] = false;
    }
  }

  @override
  void dispose() {
    _animationController.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  // Function to toggle expanded state
  void _toggleExpanded(int index) {
    setState(() {
      _expandedStates[index] = !(_expandedStates[index] ?? false);
    });
  }
  
  // Function to select a project
  void _selectProject(int index) {
    setState(() {
      if (_selectedProjectIndex == index) {
        _selectedProjectIndex = -1; // Deselect if already selected
      } else {
        _selectedProjectIndex = index;
      }
    });
  }

  Widget _buildProjectCard(JavaFullStackProjectModel project, int index, BuildContext context, double maxWidth) {
    final bool isExpanded = _expandedStates[index] ?? false;
    final bool isSelected = _selectedProjectIndex == index;
    
    // Generate complementary colors
    final Color accentColor = HSLColor.fromColor(project.color).withLightness(0.7).toColor();
    final Color darkAccent = HSLColor.fromColor(project.color).withLightness(0.2).withSaturation(0.8).toColor();
    
    // Check if links are available
    final bool hasFrontendOnly = project.gitHubRepoFrontEnd.isNotEmpty && 
                                project.gitHubRepoFrontEnd == project.gitHubRepoBackEnd;
    final bool hasBothRepos = project.gitHubRepoFrontEnd.isNotEmpty && 
                             project.gitHubRepoBackEnd.isNotEmpty &&
                             project.gitHubRepoFrontEnd != project.gitHubRepoBackEnd;
    final bool hasDemo = project.deploymentLink.isNotEmpty;
    final bool hasVideo = project.videoLink.isNotEmpty;
    
    // Parallax effect calculation
    final double parallaxOffset = (_scrollOffset - (index * 300)) / 10;
    final double parallax = math.min(30, math.max(-30, parallaxOffset));
    
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0.0, end: 1.0),
      duration: Duration(milliseconds: 800 + (index * 100)),
      curve: Curves.easeOutQuint,
      builder: (context, value, child) {
        return Transform.translate(
          offset: Offset(0, 50 * (1 - value)),
          child: Opacity(
            opacity: value,
            child: GestureDetector(
              onTap: () => _selectProject(index),
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 500),
                curve: Curves.easeOutQuint,
                margin: const EdgeInsets.symmetric(vertical: 20, horizontal: 5),
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(isSelected ? 32 : 24),
                  boxShadow: [
                    BoxShadow(
                      color: project.color.withOpacity(isSelected ? 0.4 : 0.2),
                      blurRadius: isSelected ? 40 : 20,
                      spreadRadius: isSelected ? 2 : -5,
                      offset: Offset(0, isSelected ? 10 : 15),
                    ),
                    BoxShadow(
                      color: Colors.black.withOpacity(0.3),
                      blurRadius: 20,
                      offset: const Offset(0, 10),
                    ),
                  ],
                ),
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(isSelected ? 32 : 24),
                  child: BackdropFilter(
                    filter: ImageFilter.blur(sigmaX: 20, sigmaY: 20),
                    child: Container(
                      width: maxWidth,
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                          colors: [
                            darkAccent.withOpacity(0.9),
                            const Color(0xFF1F2233).withOpacity(0.8),
                            darkAccent.withOpacity(0.7),
                          ],
                          stops: const [0.0, 0.5, 1.0],
                        ),
                        borderRadius: BorderRadius.circular(isSelected ? 32 : 24),
                        border: Border.all(
                          color: project.color.withOpacity(isSelected ? 0.6 : 0.3),
                          width: isSelected ? 2.0 : 1.5,
                        ),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          // Project card header with cool gradient and title
                          _buildProjectHeader(project, index, accentColor, parallax),
                          
                          // Project content (conditionally shown when selected)
                          AnimatedSize(
                            duration: const Duration(milliseconds: 500),
                            curve: Curves.easeOutQuart,
                            child: Container(
                              height: isSelected ? null : 0,
                              child: isSelected ? Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  // Description section
                                  _buildDescriptionSection(project),
                                  
                                  // Tech stack section
                                  _buildTechStackSection(project),
                                  
                                  // Animated features section
                                  _buildFeaturesSection(project, isExpanded),
                                  
                                  // Action buttons
                                  _buildActionButtons(project, hasFrontendOnly, hasBothRepos, hasDemo, hasVideo),
                                ],
                              ) : Container(),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        );
      },
    );
  }

  Widget _buildProjectHeader(JavaFullStackProjectModel project, int index, Color accentColor, double parallax) {
    return Stack(
      clipBehavior: Clip.none,
      children: [
        // Background with gradient and parallax
        Container(
          height: 180,
          
          decoration: BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [
                project.color.withOpacity(0.8),
                project.color.withOpacity(0.4),
              ],
              stops: const [0.0, 1.0],
            ),
            borderRadius: const BorderRadius.only(
              topLeft: Radius.circular(24),
              topRight: Radius.circular(24),
            ),
          ),
          // Abstract pattern overlay for visual interest
          child: Stack(
            children: [
              // Geometric patterns with parallax
              Positioned(
                right: -20 + (parallax / 2),
                top: -30 + parallax,
                child: Transform.rotate(
                  angle: 0.3,
                  child: Container(
                    height: 100,
                    width: 100,
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        colors: [
                          accentColor.withOpacity(0.8),
                          accentColor.withOpacity(0.0),
                        ],
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                      ),
                      borderRadius: BorderRadius.circular(20),
                    ),
                  ),
                ),
              ),
              Positioned(
                left: 40 - (parallax / 3),
                bottom: -20 + parallax,
                child: Transform.rotate(
                  angle: -0.5,
                  child: Container(
                    height: 70,
                    width: 70,
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        colors: [
                          Colors.white.withOpacity(0.3),
                          Colors.white.withOpacity(0.0),
                        ],
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                      ),
                      borderRadius: BorderRadius.circular(16),
                    ),
                  ),
                ),
              ),
              
              // Light beam effect
              Positioned.fill(
                child: ClipRRect(
                  borderRadius: const BorderRadius.only(
                    topLeft: Radius.circular(24),
                    topRight: Radius.circular(24),
                  ),
                  child: Stack(
                    children: [
                      // Multiple light beams for dynamic effect
                      for (int i = 0; i < 3; i++)
                        Positioned(
                          top: -120,
                          left: 50.0 + (i * 80) + parallax,
                          child: Transform.rotate(
                            angle: 0.3 + (i * 0.2),
                            child: Container(
                              height: 300,
                              width: 40,
                              decoration: BoxDecoration(
                                gradient: LinearGradient(
                                  begin: Alignment.topCenter,
                                  end: Alignment.bottomCenter,
                                  colors: [
                                    Colors.white.withOpacity(0.6),
                                    Colors.white.withOpacity(0),
                                  ],
                                ),
                                borderRadius: BorderRadius.circular(20),
                              ),
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
        
        // Title with glass card effect
        Positioned(
           top: 5,
          left: 10,
          right: 10,
          child: Center(
            child: ClipRRect(
              borderRadius: BorderRadius.circular(16),
              child: BackdropFilter(
                filter: ImageFilter.blur(sigmaX: 10, sigmaY: 10),
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 16),
                  decoration: BoxDecoration(
                    color: Colors.black.withOpacity(0.2),
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(
                      color: Colors.white.withOpacity(0.2),
                      width: 1.5,
                    ),
                  ),
                  child: Row(
                    
                    children: [
                      // Project icon
                      Container(
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(
                          color: project.color.withOpacity(0.2),
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(
                            color: project.color.withOpacity(0.4),
                            width: 1,
                          ),
                          boxShadow: [
                            BoxShadow(
                              color: project.color.withOpacity(0.3),
                              blurRadius: 8,
                              spreadRadius: 0,
                            ),
                          ],
                        ),
                        child: Icon(
                          Icons.code_rounded,
                          color: Colors.white,
                          size: 20,
                        ),
                      ),
                      const SizedBox(width: 12),
                      // Project title
                      Flexible(
                        child: Text(
                          project.title,
                          style: GoogleFonts.poppins(
                            fontSize: 20,
                            fontWeight: FontWeight.bold,
                            color: Colors.white,
                            letterSpacing: 0.5,
                            shadows: [
                              BoxShadow(
                                color: accentColor.withOpacity(0.9),
                                blurRadius: 8,
                                offset: const Offset(0, 0),
                              ),
                              BoxShadow(
                                color: Colors.white.withOpacity(0.5),
                                blurRadius: 1,
                                offset: const Offset(0, 0),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
        
        // Click indicator
        Positioned(
          bottom: 10,
          left: 0,
          right: 0,
          child: Center(
            child: Container(
              width: 30,
              height: 30,
              decoration: BoxDecoration(
                color: Colors.white,
                shape: BoxShape.circle,
                boxShadow: [
                  BoxShadow(
                    color: project.color.withOpacity(0.5),
                    blurRadius: 8,
                    spreadRadius: 2,
                  ),
                ],
              ),
              child: Icon(
                _selectedProjectIndex == index ? Icons.expand_less : Icons.expand_more,
                size: 20,
                color: project.color,
              ),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildDescriptionSection(JavaFullStackProjectModel project) {
    return Container(
      margin: const EdgeInsets.fromLTRB(5, 20, 5, 0),
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.black.withOpacity(0.2),
        borderRadius: BorderRadius.circular(24),
        border: Border.all(
          color: Colors.white.withOpacity(0.1),
          width: 1,
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.2),
            blurRadius: 15,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Description header
          Row(
            children: [
              Icon(
                Icons.description,
                color: project.color,
                size: 22,
              ),
              const SizedBox(width: 10),
              Text(
                "Overview",
                style: GoogleFonts.poppins(
                  fontSize: 18,
                  fontWeight: FontWeight.w600,
                  color: project.color,
                  letterSpacing: 0.5,
                ),
              ),
            ],
          ),
          
          const SizedBox(height: 12),
          
          // Description text
          Text(
            project.description,
            style: GoogleFonts.inter(
              fontSize: 16,
              height: 1.6,
              color: Colors.white.withOpacity(0.9),
              letterSpacing: 0.3,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildTechStackSection(JavaFullStackProjectModel project) {
    return Container(
      margin: const EdgeInsets.fromLTRB(5, 20, 5, 0),
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.black.withOpacity(0.2),
        borderRadius: BorderRadius.circular(24),
        border: Border.all(
          color: Colors.white.withOpacity(0.1),
          width: 1,
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Tech stack header
          Row(
            children: [
              Icon(
                Icons.code,
                color: project.color,
                size: 22,
              ),
              const SizedBox(width: 10),
              Text(
                "Tech Stack",
                style: GoogleFonts.poppins(
                  fontSize: 18,
                  fontWeight: FontWeight.w600,
                  color: project.color,
                  letterSpacing: 0.5,
                ),
              ),
            ],
          ),
          
          const SizedBox(height: 16),
          
          // Tech stack chips with staggered animation
          Wrap(
            spacing: 10,
            runSpacing: 12,
            children: project.techStack.asMap().entries.map((entry) {
              int index = entry.key;
              String tech = entry.value;
              
              return TweenAnimationBuilder<double>(
                tween: Tween(begin: 0.0, end: 1.0),
                duration: Duration(milliseconds: 400 + (index * 100)),
                curve: Curves.easeOutQuint,
                builder: (context, value, child) {
                  return Transform.scale(
                    scale: value,
                    child: Opacity(
                      opacity: value,
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            begin: Alignment.topLeft,
                            end: Alignment.bottomRight,
                            colors: [
                              project.color.withOpacity(0.7),
                              project.color.withOpacity(0.3),
                            ],
                          ),
                          borderRadius: BorderRadius.circular(50),
                          boxShadow: [
                            BoxShadow(
                              color: project.color.withOpacity(0.4),
                              blurRadius: 10,
                              offset: const Offset(0, 4),
                            ),
                          ],
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Container(
                              width: 8,
                              height: 8,
                              decoration: BoxDecoration(
                                color: Colors.white.withOpacity(0.9),
                                shape: BoxShape.circle,
                                boxShadow: [
                                  BoxShadow(
                                    color: Colors.white.withOpacity(0.8),
                                    blurRadius: 4,
                                    spreadRadius: 1,
                                  ),
                                ],
                              ),
                            ),
                            const SizedBox(width: 8),
                            Text(
                              tech,
                              style: GoogleFonts.inter(
                                fontSize: 14,
                                fontWeight: FontWeight.w600,
                                color: Colors.white,
                                letterSpacing: 0.5,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  );
                },
              );
            }).toList(),
          ),
        ],
      ),
    );
  }

  Widget _buildFeaturesSection(JavaFullStackProjectModel project, bool isExpanded) {
    return Container(
      margin: const EdgeInsets.fromLTRB(5, 20, 5, 0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Features header with expand button
          GestureDetector(
            onTap: () => _toggleExpanded(_selectedProjectIndex),
            child: Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: project.color.withOpacity(0.2),
                borderRadius: BorderRadius.circular(24),
                border: Border.all(
                  color: project.color.withOpacity(0.3),
                  width: 1,
                ),
                boxShadow: [
                  BoxShadow(
                    color: project.color.withOpacity(0.2),
                    blurRadius: 10,
                    offset: const Offset(0, 4),
                  ),
                ],
              ),
              child: Row(
                children: [
                  Icon(
                    Icons.star,
                    color: project.color,
                    size: 22,
                  ),
                  const SizedBox(width: 10),
                  Text(
                    "Key Features",
                    style: GoogleFonts.poppins(
                      fontSize: 18,
                      fontWeight: FontWeight.w600,
                      color: project.color,
                      letterSpacing: 0.5,
                    ),
                  ),
                  const Spacer(),
                  TweenAnimationBuilder<double>(
                    tween: Tween(begin: 0.0, end: isExpanded ? 1.0 : 0.0),
                    duration: const Duration(milliseconds: 300),
                    builder: (context, value, child) {
                      return Transform.rotate(
                        angle: value * math.pi,
                        child: Container(
                          padding: const EdgeInsets.all(8),
                          decoration: BoxDecoration(
                            color: Colors.white.withOpacity(0.1),
                            shape: BoxShape.circle,
                          ),
                          child: Icon(
                            Icons.keyboard_arrow_down,
                            color: project.color,
                            size: 20,
                          ),
                        ),
                      );
                    },
                  ),
                ],
              ),
            ),
          ),
          
          // Feature list with animated reveal
          AnimatedContainer(
            duration: const Duration(milliseconds: 500),
            curve: Curves.easeOutQuart,
            margin: EdgeInsets.only(top: isExpanded ? 10 : 0),
            padding: EdgeInsets.all(isExpanded ? 5 : 0),
            decoration: BoxDecoration(
              color: isExpanded ? Colors.black.withOpacity(0.15) : Colors.transparent,
              borderRadius: BorderRadius.circular(20),
              border: isExpanded ? Border.all(
                color: Colors.white.withOpacity(0.1),
                width: 1,
              ) : null,
            ),
            child: ClipRect(
              child: AnimatedCrossFade(
                firstChild: Container(height: 0),
                secondChild: Column(
                  children: project.bulletPoints.asMap().entries.map((entry) {
                    int idx = entry.key;
                    String point = entry.value;
                    
                    return TweenAnimationBuilder<double>(
                      tween: Tween(begin: 0.0, end: 1.0),
                      duration: Duration(milliseconds: 400 + (idx * 100)),
                      curve: Curves.easeOutCubic,
                      builder: (context, value, child) {
                        return Transform.translate(
                          offset: Offset(0, 20 * (1 - value)),
                          child: Opacity(
                            opacity: value,
                            child: Container(
                              margin: const EdgeInsets.only(bottom: 16),
                              padding: const EdgeInsets.all(12),
                              decoration: BoxDecoration(
                                color: Colors.black.withOpacity(0.2),
                                borderRadius: BorderRadius.circular(16),
                                border: Border.all(
                                  color: project.color.withOpacity(0.2),
                                  width: 1,
                                ),
                              ),
                              child: Row(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Container(
                                    margin: const EdgeInsets.only(top: 6, right: 12),
                                    width: 8,
                                    height: 8,
                                    decoration: BoxDecoration(
                                      color: project.color,
                                      shape: BoxShape.circle,
                                      boxShadow: [
                                        BoxShadow(
                                          color: project.color.withOpacity(0.7),
                                          blurRadius: 6,
                                          spreadRadius: 1,
                                        ),
                                      ],
                                    ),
                                  ),
                                  Expanded(
                                    child: Text(
                                      point,
                                      style: GoogleFonts.inter(
                                        fontSize: 15,
                                        color: Colors.white.withOpacity(0.9),
                                        height: 1.5,
                                        letterSpacing: 0.3,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        );
                      },
                    );
                  }).toList(),
                ),
                crossFadeState: isExpanded ? CrossFadeState.showSecond : CrossFadeState.showFirst,
                duration: const Duration(milliseconds: 300),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildActionButtons(
    JavaFullStackProjectModel project,
    bool hasFrontendOnly,
    bool hasBothRepos,
    bool hasDemo,
    bool hasVideo
  ) {
    return Container(
      margin: const EdgeInsets.fromLTRB(5, 20, 5, 30),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Links header
          Padding(
            padding: const EdgeInsets.only(left: 4, bottom: 16),
            child: Text(
              "Project Links",
              style: GoogleFonts.poppins(
                fontSize: 18,
                fontWeight: FontWeight.w600,
                color: project.color,
                letterSpacing: 0.5,
              ),
            ),
          ),
          
          // Action buttons with glass effect
          Wrap(
            spacing: 16,
            runSpacing: 16,
            alignment: WrapAlignment.center,
            children: [
              if (hasFrontendOnly)
                _buildActionButton(
                  "GitHub Repo",
                  Icons.code,
                  project.color,
                  () => _launchURL(project.gitHubRepoFrontEnd),
                ),
                
              if (hasBothRepos) ...[
                _buildActionButton(
                  "Frontend",
                  Icons.web,
                  project.color,
                  () => _launchURL(project.gitHubRepoFrontEnd),
                ),
                _buildActionButton(
                  "Backend",
                  Icons.storage,
                  project.color,
                  () => _launchURL(project.gitHubRepoBackEnd),
                ),
              ],
              
              if (hasDemo)
                _buildActionButton(
                  "Live Demo",
                  Icons.play_circle_fill,
                  project.color,
                  () => _launchURL(project.deploymentLink),
                ),
                
              if (hasVideo)
                _buildActionButton(
                  "Watch Video",
                  Icons.video_library,
                  project.color,
                  () => _launchURL(project.videoLink),
                ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildActionButton(String text, IconData icon, Color color, VoidCallback onPressed) {
    return Container(
      height: 54,
      width: 150,
      child: ElevatedButton(
        onPressed: onPressed,
        style: ElevatedButton.styleFrom(
          padding: EdgeInsets.zero,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(18),
          ),
        ),
        child: Ink(
          decoration: BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [
                color.withOpacity(0.9),
                color.withOpacity(0.5),
              ],
            ),
            borderRadius: BorderRadius.circular(18),
            boxShadow: [
              BoxShadow(
                color: color.withOpacity(0.4),
                blurRadius: 15,
                offset: const Offset(0, 8),
              ),
            ],
          ),
          child: Container(
            alignment: Alignment.center,
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(
                  icon,
                  color: Colors.white,
                  size: 20,
                ),
                const SizedBox(width: 10),
                Text(
                  text,
                  style: GoogleFonts.inter(
                    fontSize: 15,
                    fontWeight: FontWeight.w600,
                    color: Colors.white,
                    letterSpacing: 0.5,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

   Future<void> _launchURL(String url) async {
    final Uri uri = Uri.parse(url);
    
    // For web, use this approach
    if (await canLaunchUrl(uri)) {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
    } else {
      // Fallback for older Flutter versions
      try {
        await launchUrl(uri);
      } catch (e) {
        debugPrint('Could not launch $url: $e');
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final Size screenSize = MediaQuery.of(context).size;
    final double maxWidth = screenSize.width > 800 ? 800 : screenSize.width - 40;
    
    return Consumer<CurrentState>(
      builder: (context, currentState, _) => Scaffold(
        backgroundColor: const Color(0xFF0F1419),
        extendBodyBehindAppBar: true,
        body: Container(
          width: double.infinity,
          height: double.infinity,
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topRight,
              end: Alignment.bottomLeft,
              colors: [
                Color(0xFF1A1D29),
                Color(0xFF0F1419),
                Color(0xFF0A0E13),
              ],
            ),
          ),
          child: SafeArea(
            top: false,
            child: FadeTransition(
              opacity: _fadeAnimation,
              child: SlideTransition(
                position: _slideAnimation,
                child: Stack(
                  children: [
                    // Background particles for visual interest
                    ..._buildParticles(screenSize),
                    
                    // Main content with vertical scrolling
                    ListView.builder(
                      controller: _scrollController,
                      physics: const BouncingScrollPhysics(),
                      padding: EdgeInsets.only(
                        top: 5,
                        bottom: 100,
                      ),
                      itemCount: Data.javaProjects.length,
                      itemBuilder: (context, index) {
                        return _buildProjectCard(
                          Data.javaProjects[index],
                          index,
                          context,
                          maxWidth,
                        );
                      },
                    ),
                    
                    // Floating header with glass effect
                    _buildFloatingHeader(),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
  
  // Decorative particles for background effect
  List<Widget> _buildParticles(Size screenSize) {
    final List<Widget> particles = [];
    final random = math.Random();
    
    for (int i = 0; i < 20; i++) {
      final double size = random.nextDouble() * 6 + 2;
      final double x = random.nextDouble() * screenSize.width;
      final double y = random.nextDouble() * screenSize.height;
      
      particles.add(
        Positioned(
          left: x,
          top: y,
          child: TweenAnimationBuilder<double>(
            tween: Tween(begin: 0.0, end: 1.0),
            duration: Duration(milliseconds: 1000 + random.nextInt(1000)),
            builder: (context, value, child) {
              return Opacity(
                opacity: value * 0.7,
                child: Container(
                  width: size,
                  height: size,
                  decoration: BoxDecoration(
                    color: HSLColor.fromColor(Colors.white)
                      .withLightness(0.8)
                      .withSaturation(0.4)
                      .toColor()
                      .withOpacity(0.8),
                    shape: BoxShape.circle,
                    boxShadow: [
                      BoxShadow(
                        color: Colors.white.withOpacity(0.6),
                        blurRadius: size * 2,
                        spreadRadius: size / 2,
                      ),
                    ],
                  ),
                ),
              );
            },
          ),
        ),
      );
    }
    
    return particles;
  }
  
  // Floating header with glass effect
  Widget _buildFloatingHeader() {
    return Positioned(
      top: 0,
      left: 0,
      right: 0,
      child: ClipRRect(
        child: BackdropFilter(
          filter: ImageFilter.blur(sigmaX: 10, sigmaY: 10),
          child: Container(
            
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [
                  Colors.black.withOpacity(0.7),
                  Colors.black.withOpacity(0.3),
                ],
              ),
              
            ),
            
          ),
        ),
      ),
    );
  }
}