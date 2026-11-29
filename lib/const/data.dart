import 'package:device_frame/device_frame.dart';
import 'package:flutter/material.dart';
import 'package:portfolio/Models/app_model.dart';
import 'package:portfolio/Models/colors_model.dart';
import 'package:portfolio/Models/device_model.dart';
import 'package:portfolio/Models/education_model.dart';
import 'package:portfolio/Models/achievement_model.dart';
import 'package:portfolio/Models/javaFullStackProjectModel.dart';
import 'package:portfolio/Models/project_model.dart';
import 'package:portfolio/Models/select_project_model.dart';
import 'package:portfolio/Models/skill_model.dart';
import 'package:portfolio/miniProjects/about.dart';
import 'package:portfolio/miniProjects/education.dart';
import 'package:portfolio/miniProjects/achievements.dart';


import 'package:portfolio/miniProjects/dev_stats.dart';
import 'package:portfolio/miniProjects/experience.dart';
import 'package:portfolio/miniProjects/javaProject.dart';
import 'package:portfolio/miniProjects/terminal.dart';
import 'package:portfolio/miniProjects/project.dart';
import 'package:portfolio/miniProjects/skills.dart';
import 'package:portfolio/models/experience_model.dart';
import 'package:portfolio/widgets/selectOptionScreen.dart';
const double baseHeight = 790;
const double baseWidth = 1440;
class Data {
    static List<SelectProjectModel> selectProjectList = [
        SelectProjectModel(projectName:  "Flutter Projects", screen:  ProjectsScreen()), 
        SelectProjectModel(projectName:  "Java Full Stack Projects", screen:  JavaprojectScreen()),
    ];




   static List<JavaFullStackProjectModel> javaProjects = [
    JavaFullStackProjectModel(
  title: "MeetSpace — AI-Powered Video Conferencing Platform",
  techStack: [
    "Spring Boot",
    "React",
    "LiveKit SFU",
    "WebRTC",
    "MySQL",
    "STOMP WebSocket",
    "Redux",
    "Whisper AI",
    "Gemini AI",
    "JWT"
  ],

  gitHubRepoFrontEnd: "https://github.com/atharvajagtap112/Video--Conferencing-Platform-",
  gitHubRepoBackEnd: "",

  description:
      "MeetSpace is a full-stack AI-powered video conferencing platform built as a Google Meet/Zoom alternative. It enables secure real-time communication using LiveKit SFU for WebRTC media streaming and STOMP WebSocket for signaling. The platform includes browser-based meeting recording, AI-generated meeting summaries, dual JWT authentication, and collaborative features for seamless online meetings.",

  deploymentLink: "",

  bulletPoints: [
    "Built a scalable video conferencing platform using LiveKit SFU for WebRTC media streaming and STOMP WebSocket for real-time signaling.",
    "Implemented browser-based meeting recording with AI-powered post-meeting transcription using Whisper AI and automatic meeting summarization with Gemini AI.",
    "Developed secure dual JWT authentication for both REST APIs and WebSocket connections to ensure authenticated real-time communication.",
    "Integrated collaboration features including dynamic video grid, screen sharing, in-meeting chat, hand raise, and participant management.",
    "Used pessimistic database locking to handle concurrent meeting operations and maintain data consistency.",
    "Designed meeting history with automatic storage of recordings, transcripts, AI-generated summaries, and participant details for future reference.",
    "Built a responsive React frontend with Redux for efficient state management and a seamless real-time meeting experience."
  ],

  videoLink: "",
  color: const Color(0xFF10B981),
),
  JavaFullStackProjectModel(
  title: "IntelliShopy (AI-Powered E-Commerce Web App)",
  techStack: [
    // Frontend
    "React",
    "Redux",
    "React Router",
    "Tailwind CSS",
    "Material UI",

    // Backend & Architecture
    "Spring Boot 3",
    "Spring Security",
    "JWT Authentication",
    "Spring Cloud Gateway",
    "Eureka Service Registry",
    "Microservices Architecture",

    // Data & Messaging
    "MySQL",
    "Redis",
    "Apache Kafka",

    // AI / ML
    "Google Gemini API (Semantic Search)",
    "Python",
    "FastAPI",
    "CLIP (Image Embeddings)",
    "FAISS (Vector Similarity Search)",
    "PyTorch",

    // Payments
    "Razorpay",

    // Observability & DevOps
    "Spring Boot Admin",
    "Zipkin (Distributed Tracing)",
    "Docker"
  ],

  gitHubRepoFrontEnd: "https://github.com/atharvajagtap112/IntelliShopy",
  gitHubRepoBackEnd: "https://github.com/atharvajagtap112/IntelliShopy",

  description:
    "Production-ready AI-powered e-commerce platform built using a microservices architecture. "
    "Supports semantic text-based product search using Google Gemini API and image-based visual search "
    "using CLIP embeddings and FAISS vector similarity. Features event-driven order processing with Kafka, "
    "Redis caching for high performance, secure JWT-based authentication, and full system observability.",

  deploymentLink: "https://intellishopy.vercel.app",

  bulletPoints: [
    "Architected a scalable microservices-based e-commerce platform using Spring Boot, Spring Cloud Gateway, and Eureka service discovery.",
    "Implemented AI-driven product discovery, combining semantic text search using Gemini and image-based visual search using CLIP and FAISS.",
    "Designed and deployed a Python-based ML microservice using FastAPI for image embedding generation and vector similarity search.",
    "Built an event-driven architecture with Apache Kafka for asynchronous order confirmation and email notifications.",
    "Optimized performance using Redis cache-aside strategy, reducing database latency by approximately 70%.",
    "Secured backend APIs with JWT-based stateless authentication using Spring Security.",
    "Integrated Razorpay payment gateway with payment verification and callback handling.",
    "Enabled centralized monitoring with Spring Boot Admin and distributed tracing using Zipkin.",
    "Containerized backend and ML services using Docker for consistent local and production deployments."
  ],

    videoLink: "",

  color: const Color(0xFF00D4FF), // Cyan liquid glass
),

JavaFullStackProjectModel(
  title: "Axilink — AI-Powered Wireless Motion-Controlled Mouse & Screen Mirroring App",
  techStack: [
    "Flutter",
    "Spring Boot",
    "Python",
    "WebSocket",
    "STOMP",
    "PyAutoGUI",
    "Tkinter",
    "mss",
    "Azure Speech-to-Text",
    "Azure Computer Vision (Read API)"
  ],
  gitHubRepoFrontEnd: "https://github.com/atharvajagtap112/Axilink",
  gitHubRepoBackEnd: "https://github.com/atharvajagtap112/Axilink",

  description:
      "Axilink is an AI-powered cross-platform system that transforms a smartphone into a wireless desktop controller. It offers two interaction modes: motion-based cursor control using the phone’s gyroscope, and real-time screen mirroring with touch interaction. The platform integrates Azure AI services for voice-based commands and OCR, enabling hands-free control and text extraction from non-selectable desktop content, all optimized for low latency and secure multi-device sessions.",

  deploymentLink: "",

  bulletPoints: [
    "Motion Control Mode: Hands-free desktop navigation using smartphone gyroscope with natural mouse actions (tap = left click, double tap = double click, hold = right click, swipe = scroll), plus a dedicated keyboard for typing.",
    "Screen Mirroring Mode: Real-time desktop screen streaming to mobile with adaptive quality, precise touch interaction, and a draggable transparent on-screen keyboard that does not block content.",
    "AI Voice Control: Integrated Azure Speech-to-Text to execute desktop commands such as click, scroll, type, backspace, enter, and navigation through voice input.",
    "AI Text Extraction (OCR): Uses Azure Computer Vision (Read API) to extract and copy text from screenshots, PDFs, images, and non-selectable UI elements during screen mirroring.",
    "Secure Session-Based Connectivity: Device pairing via QR code or 4-digit code, with each session isolated using Spring Boot and STOMP-based WebSocket topics.",
    "Built a modular architecture using Flutter (mobile), Spring Boot (backend relay), and Python (desktop client) to ensure low-latency, real-time synchronization across devices.",
    "Optimized screen streaming with dynamic JPEG compression and efficient input handling for smooth cursor movement, touch clicks, scrolling, and keyboard input."
  ],

  videoLink: "https://www.youtube.com/watch?v=jjw0VxjGHvM",
  color: const Color(0xFF6C63FF), // Violet-blue tech vibe
),


JavaFullStackProjectModel( 
  title: "Drive Clone",
  techStack: ["Spring Boot", "React", "MySQL", "REST API", "Multipart"],
  gitHubRepoFrontEnd: "https://github.com/atharvajagtap112/Drive-FE",
  gitHubRepoBackEnd: "https://github.com/atharvajagtap112/Drive-BE",
  description: "A Drive-like file storage system with REST APIs for uploading, listing, downloading, and deleting files, with metadata stored in MySQL and files stored locally.",
  deploymentLink: "",
  bulletPoints: [
    "Developed a Drive-like file storage system using Spring Boot and React with MySQL for storing file metadata and paths.",
    "Implemented REST APIs for uploading, listing, downloading, and deleting files efficiently.",
    "Used Multipart handling in Spring Boot to manage file uploads and storage in a local directory.",
    "Integrated React frontend for seamless file management and interaction with backend APIs."
  ],
  videoLink: "", // replace with actual video link if any
  color: const Color(0xFF4CAF50), // Green shade for Drive Clone
),


];

  static List<ProjectModel> projects = [
    ProjectModel(
      title: 'T Store ( E-Commerce App )',
      techStack: ['Flutter', 'Firebase', 'Getx', 'Get Storage', ],
      gitHubRepo: 'https://github.com/atharvajagtap112/TStore',
      description: 'T Store is a fully functional e-commerce app built using Flutter, featuring Razorpay integration for secure payments.',
      videoLink: 'https://youtu.be/zS_XR773M0g?si=6yxSOO-HV1xmuRUR',
      imageUrl: 'assets/portfolio_preview.png',
      duration: '2 months',
      bulletPoints: [

        "Onboarding Screens: Showcased during the first launch for new users.",
"Authentication: Supports Google sign-in and email/password login using Firebase.",
"Wishlist and Cart: Products are stored locally using get_storage: ^2.1.1 for quick access.",
"Dynamic UI: Fully supports both light mode and dark mode.",
'Secure Payments: Integrated with Razorpay for secure transactions.',
"Reviews and Ratings: Users can add reviews and upload product images post-delivery.",
"Responsive Design: Optimized for various screen sizes using Flutter."
      ]
    ),
     ProjectModel(
      title: 'Fee Tracker App',
      techStack: ['Flutter', 'Firebase', 'Get Storage', ],
      gitHubRepo: 'https://github.com/atharvajagtap112/Fee-Tracker-App',
      description: 'I developed a fee tracker app that is currently being used by a tuition teacher. She uses the app to track student fees, which automatically reset on a specified date and mark all fees as unpaid for the next cycle, making fee management more efficient.',
      videoLink: '',
      imageUrl: 'assets/portfolio_preview.png',
      duration: '2 months',
      bulletPoints: [ 
       "I developed a fee tracker app that is currently being used by a tuition teacher.",
       "She uses the app to track student fees, which automatically reset on a specified date and mark all fees as unpaid for the next cycle, making fee management more efficient."
      ]
    ),
     ProjectModel(
      title: 'Meals App',
      techStack: ['Flutter', 'Firebase', 'Riverpod', ],
      gitHubRepo: 'https://github.com/atharvajagtap112/meals_app',
      description: 'Created a Flutter app that provides a list of meal recipes, featuring animations, favorite meal options, and custom filters for personalized meal recommendations',
      videoLink: 'https://www.linkedin.com/posts/atharva-jagtap112_flutterdev-mobiledevelopment-uxdesign-activity-7233503251290087424-5Mq0?utm_source=share&utm_medium=member_desktop',
      imageUrl: 'assets/portfolio_preview.png',
      duration: '2 months',
      bulletPoints: ["This app goes beyond just listing meals, offering a rich user experience.",
"It includes smooth animations that enhance the app's visual appeal.",
"A customizable drawer has been added for seamless navigation.",
"The smart filtering system tailors the meal list based on user preferences.",
"A favoriting feature allows users to save and quickly access their top picks."]
    ),
     ProjectModel(
      title: 'Chat App',
      techStack: ['Flutter', 'Firebase', ],
      gitHubRepo: 'https://github.com/atharvajagtap112/chat_app',
      description: 'Developed a chat application with user authentication using Firebase, enabling, real-time messaging and secure data storage.',
      videoLink: '',
      imageUrl: 'assets/portfolio_preview.png',
      duration: '2 months',
      bulletPoints: ["Developed a chat application with user authentication using Firebase.",
"Enabled real-time messaging for seamless communication.",
"Implemented secure data storage to protect user information."]
    ),
    // Add more projects here
  ];   

  static List<DeviceModel> deviceModellist =[  
    DeviceModel(icon: Icons.android, deviceInfo: Devices.android.onePlus8Pro),
     DeviceModel(icon: Icons.apple ,deviceInfo: Devices.ios.iPhone13),
      DeviceModel(icon: Icons.tablet, deviceInfo: Devices.ios.iPad),
  ];

 static List<ColorModel> colorPalette = [
  ColorModel(
    color: Colors.yellowAccent,
    darkSky: false,
    gradient: const LinearGradient(
      begin: Alignment.bottomLeft,
      // transform: Grad,
      end: Alignment.topRight,
      colors: [Colors.yellowAccent, Colors.deepOrange],
    ),
  ),
  ColorModel(
    color: Colors.blue,
    gradient: const LinearGradient(
      begin: Alignment.topLeft,
      colors: [Colors.blue, Colors.black45],
    ),
  ),
  ColorModel(
      color: const Color(0xff00d6ca),
      gradient: const LinearGradient(
        colors: [Color(0xff00ebd5), Color(0xff293474)],
        stops: [0, 1],
        begin: Alignment.bottomRight,
        end: Alignment.topLeft,
      )),
  ColorModel(
    color: const Color(0xff123cd1),
    darkSky: false,
    gradient: const LinearGradient(
      begin: Alignment.topLeft,
      end: Alignment(-0.31, 0.95),
      colors: [Color(0xFF1042F4), Color(0x00203EA6)],
    ),
  ),
  ColorModel(
    color: Colors.purple,
    gradient: const LinearGradient(
      colors: [Color(0xffc95edb), Colors.black12],
      stops: [0, 1],
      begin: Alignment.topLeft,
      end: Alignment.bottomRight,
    ),
  ),
  ColorModel(
    color: const Color(0xfff35a32),
    gradient: const LinearGradient(
      begin: Alignment.bottomLeft,
      end: Alignment.topRight,
      colors: [Colors.indigo, Colors.deepOrange], // Adjust colors as needed
    ),
  ),
];
}
final List<EducationModel> education = [
  EducationModel(
    color: Colors.red,
    location: "Pune, MAHARASHTRA",
    title: 'Computer Engineering',
    company: 'D.Y. Patil College of Engineering, Akurdi',
    startDate: 'June 2023',
    endDate: 'Present',
    bulletPoints: [
      "Currently pursuing BE in Computer Engineering, second year.",
      
    ],
    logoPath: 'assets/images/dyp_logo.png',  // Add your college logo
    grade: '9.2 CGPA',  // Add your actual grade
    degree: 'B.Tech',
    skills: [
      'C++',
      'Java',
      'Data Structures',
      'Algorithms',
      'Object-Oriented Programming',
    ],
    isCurrently: true,
  ),
  EducationModel(
    color: Colors.blue,
    location: "Pune, MAHARASHTRA",
    title: 'Higher Secondary Education (HSC)',
    company: 'Shree Samarth Jr college Pune',
    startDate: 'June 2022',
    endDate: 'June 2023',
    bulletPoints: [
      'Completed HSC with score of 76%',
      
    ],
    logoPath: 'assets/images/samarth_logo.png',  // Add your college logo
    grade: '85%',  // Add your actual grade
    degree: 'HSC Science',
    skills: [
      'Physics',
      'Chemistry',
      'Mathematics',
      'English',
    ],
    isCurrently: false,
  ),
  EducationModel(
    color: Colors.purple,
    location: "Pune, MAHARASHTRA",
    title: 'Secondary School Education (SSC)',
    company: 'Priyadarshini English Medium School',
    startDate: 'June 2019',
    endDate: 'June 2020',
    bulletPoints: [
      'completed SSC with a score of 72%.',
      
    ],
    logoPath: 'assets/images/priyadarshini_logo.png',  // Add your school logo
    grade: '92%',  // Add your actual grade
    degree: 'SSC',
    skills: [
      'Mathematics',
      'Science',
      'English',
      'Social Studies',
    ],
    isCurrently: false,
  ),
];

final List<JobExperience> jobExperiences = [
  JobExperience(
  color: Colors.blue,
  location: "Remote",
  title: "Full Stack Developer Intern",
  company: "Binex Solutions",
  startDate: "Feb 2026",
  endDate: "Present",
  bulletPoints: [
    "Developing cross platform mobile and web applications using React Native and React.",
    "Integrating AI powered features and backend services to enhance application functionality and user experience.",
  ],
),
   JobExperience(
    color: Colors.green,
    location: "Remote-BLR",
    title: 'Flutter Developer Intern',
    company: 'WOLFPACK INTELLIGENCE LLP ',
    startDate: 'Feb 2025',
    endDate: 'May 2025',
    bulletPoints: [
  "Completed a 3-month internship as a Flutter Developer at Wolfpack Intelligence LLP.",
  "Developed and implemented responsive UI screens using Flutter based on design specifications.",
  "Integrated Firebase for real-time data storage and retrieval across the application.",
  "Implemented Firebase Authentication for secure user login via phone number verification.",
   "Gained hands-on experience in writing clean, maintainable, and scalable Dart code.",
  "Improved skills in UI/UX design thinking, state management, and backend integration.",
],),
  JobExperience(
    color: Colors.blue,
    location: "Pune",
    title: 'Android Coordinator',
    company: 'Google Developer Student Clubs',
    startDate: 'Sept 2024',
    endDate: 'Present',
    bulletPoints: [
      "Collaboration and guiding peers on tools and frameworks.",
     
      
    ],
  ),
  // Add more job experiences here...
  JobExperience(
    color: Colors.redAccent,
    location: "Pune",
    title: 'Coordinator',
    company: 'Competitive Programming and Mentorship Club.',
    startDate: 'Sept 2023',
    endDate: 'Present',
    bulletPoints: [
      "- Assisting students in developing their problem-solving skills and coding abilities.",
      "- Leet Code, Hacker Rank, Java.",

    ],
  ),
 
];

const List<AchievementModel> achievements = [
  AchievementModel(
    title: "InnovateX Hackathon",
    date: "March 2026",
    rank: 1,
    project: "Axilink",
    description:
        "Axilink again, taken back out for a different brief — the same smartphone-controlled desktop, approached from a new angle.",
    prize: "₹25,000",
  ),
  AchievementModel(
    title: "TechSprint Hackathon",
    date: "Jan 2026",
    rank: 1,
    org: "Google Developer Groups",
    project: "Axilink",
    description:
        "A desktop you drive from your phone, with interactive screen mirroring between the two.",
  ),
  AchievementModel(
    title: "Project-Based Competition",
    date: "April 2025",
    rank: 3,
    project: "Campus Connect",
    description:
        "One app for every club's events on campus, plus college news and anonymous student chat.",
  ),
];

// Tier 1 = "primarily using…" from the bio, backed by project counts.
// Tier 2 = "hands-on experience with…" plus what recurs across projects.
// Tier 3 = shipped with, but not a specialism.
const List<SkillsModel> skills = [
  // ── tier 1 ──────────────────────────────────────────────────────────────
  SkillsModel(skillName: "Flutter", tier: 1, group: "client"),
  SkillsModel(skillName: "Dart", tier: 1, group: "client"),
  SkillsModel(skillName: "Java", tier: 1, group: "server"),
  SkillsModel(skillName: "Spring Boot", tier: 1, group: "server"),
  SkillsModel(skillName: "React", tier: 1, group: "client"),
  SkillsModel(skillName: "Microservices", tier: 1, group: "server"),

  // ── tier 2 ──────────────────────────────────────────────────────────────
  SkillsModel(skillName: "Spring Security", tier: 2, group: "server"),
  SkillsModel(skillName: "REST API", tier: 2, group: "server"),
  SkillsModel(skillName: "JWT", tier: 2, group: "server"),
  SkillsModel(skillName: "MySQL", tier: 2, group: "data"),
  SkillsModel(skillName: "Firebase", tier: 2, group: "data"),
  SkillsModel(skillName: "Kafka", tier: 2, group: "data"),
  SkillsModel(skillName: "Docker", tier: 2, group: "tooling"),
  SkillsModel(skillName: "Riverpod", tier: 2, group: "client"),
  SkillsModel(skillName: "Python", tier: 2, group: "languages"),

  // ── tier 3 ──────────────────────────────────────────────────────────────
  SkillsModel(skillName: "Provider", tier: 3, group: "client"),
  SkillsModel(skillName: "GetX", tier: 3, group: "client"),
  SkillsModel(skillName: "Get Storage", tier: 3, group: "client"),
  SkillsModel(skillName: "FlutterFlow", tier: 3, group: "client"),
  SkillsModel(skillName: "Spring", tier: 3, group: "server"),
  SkillsModel(skillName: "Junit", tier: 3, group: "tooling"),
  SkillsModel(skillName: "Mockito", tier: 3, group: "tooling"),
  SkillsModel(skillName: "Swagger", tier: 3, group: "tooling"),
  SkillsModel(skillName: "Git", tier: 3, group: "tooling"),
  SkillsModel(skillName: "Github", tier: 3, group: "tooling"),
  SkillsModel(skillName: "C++", tier: 3, group: "languages"),
  SkillsModel(skillName: "Figma", tier: 3, group: "design"),
  SkillsModel(skillName: "Blender", tier: 3, group: "design"),
];



 
 final  List<AppModel> apps = [
  AppModel(
      title: "About",
      color: const Color(0xFF0B0B10),
      icon: Icons.person,
      screen: const About()
      ),
  AppModel(
      title: "Skills",
      color: const Color(0xFF0A1930),
      icon: Icons.ac_unit_rounded,
      assetPath: "assets/icons/skill.svg",
    screen: const Skills()
      ),
  AppModel(
    title: "Youtube",
    assetPath: "assets/icons/youtube.svg",
    color: Colors.white,
    link: youtubeChannel,
  ),
  AppModel(
    title: "LinkedIn",
    assetPath: "assets/icons/linkedin.svg",
    color: Colors.white,
    link: linkedIn,
  ),
  AppModel(
    title: "X",
    assetPath: "assets/icons/x.svg",
    color: Colors.white,
    link: twitter,
  ),
 
  AppModel(
      title: "Experience",
      color :const Color(0xFF110B2B),
      icon: Icons.badge,
      screen: const Experience()
      ),
  AppModel(
    title: "Education",
    color: Colors.white,
    icon: Icons.school,
   screen: const Education(),
  ),
  AppModel(
    title: "Achievements",
    color: const Color(0xFF101014),
    assetPath: "assets/icons/achievement.svg",
    screen: const Achievements(),
  ),
  AppModel(
    title: "Terminal",
    color: const Color(0xFF0D1117),
    icon: Icons.terminal,
    screen: const TerminalApp(),
  ),
  AppModel(
    title: "Dev Stats",
    color: const Color(0xFF0D1117),
    icon: Icons.insights,
    screen: const DevStatsApp(),
  ),
  AppModel(

    title: "Github",
    assetPath: "assets/icons/github.svg",
    color: Colors.white,
    link: github,
  ),
   AppModel(

    title: "Resume",
    assetPath: "assets/icons/resume.svg",
    color: Colors.white,
    link: resumeLink,
  ),

   AppModel(
   
    title: "Gmail",
    assetPath: "assets/icons/gmail.svg",
    color: Colors.white,
    link: gmail,
  ),
   AppModel(
   
    title: "Projects",
    assetPath: "assets/icons/project.svg",
    color: const Color(0xFF090E1A),
    screen: Selectoptionscreen() 
  ), 
   
  AppModel(
   
    title: "LeetCode",
    assetPath: "assets/icons/leetcode.svg",
    color: Colors.grey[900]!,
   link: "https://leetcode.com/u/_Heyatharva/"
  ),
   AppModel(
   
    title: "Cloud",
    assetPath: "assets/icons/google-cloud-icon.svg",
    color: Colors.grey[900]!,
   link: "https://www.cloudskillsboost.google/public_profiles/9dc23324-2a17-4c98-a86a-a056bac3d7ac"
  ),
   AppModel(
   
    title: "Play Store",
    assetPath:"assets/icons/play.svg",
    color: Colors.grey[900]!,
   link: "https://play.google.com/store/apps/developer?id=Atharva+Jagtap"
  ),
    AppModel(
   
    title: "LeetStreak",
    assetPath:"assets/icons/LeetStreak.svg",
    color: Colors.grey[900]!,
   link: "https://play.google.com/store/apps/details?id=com.atharva.leetcode_streak"
  ),
];



const List<SkillsModel> languages = [
  SkillsModel(skillName: "English"),
  SkillsModel(skillName: "Marathi"),
  SkillsModel(skillName: "Hindi"),
];

 const  String youtubeChannel = "https://www.youtube.com/@DsaWithAJ";
const  String linkedIn = "https://www.linkedin.com/in/atharva-jagtap112/";
const  String github = "https://github.com/atharvajagtap112";
const  String twitter = "https://x.com/heyatharva_";

const  String resumeLink =
    "https://drive.google.com/drive/folders/1xOotBsa7jgXAPO0yqfTWG1wiozO3zUYy?usp=sharing";
const  String email = "atharvacjagtap2005@gmail.com";
 const String introduction =
"Hi, I'm Atharva Jagtap, a final-year Computer Engineering student at D.Y. Patil College of Engineering, Pune, with a CGPA of 8.9. I've always been passionate about technology, and that curiosity led me to start building projects and solving coding problems early in my engineering journey.I enjoy working across the full stack, primarily using Java, Spring Boot, React, Flutter, and microservices. I also have hands-on experience with technologies like Kafka, Redis, Docker, Spring Security, and AI integrations. Alongside development, I've solved 500+ LeetCode problems and currently have a LeetCode rating of around 1495, which has helped me build strong problem-solving skills.I've completed internships as an App Developer at Wolfpack Intelligence and currently work as a Full Stack Developer Intern at Binex Solutions, where I develop AI-powered web and mobile applications using React, Next.js, React Native, and backend services.Some of my favorite projects include IntelliShopy, an AI-powered e-commerce platform built on a microservices architecture, MeetSpace, a Google Meet-like video conferencing platform with WebRTC and AI-powered meeting summaries, and Axilink, a smartphone-controlled desktop system with real-time screen mirroring and offline AI features.Outside academics, I'm the Android Lead at Google Developer Group on Campus, where I mentor students and organize Android development activities. I've also won first place at InnovateX Hackathon and TechSprint Hackathon by GDG, which were great experiences in building products under time constraints.Apart from coding, I enjoy drawing, photography, and exploring new technologies. I genuinely enjoy building products that solve real-world problems, and that's what motivates me to keep learning and improving every day.";







const  String gmail =
    "https://play.google.com/store/apps/developer?id=AppyMonk";


 
