import 'package:device_frame/device_frame.dart';
import 'package:flutter/material.dart';
import 'package:font_awesome_flutter/font_awesome_flutter.dart';
import 'package:portfolio/Models/app_model.dart';
import 'package:portfolio/Models/colors_model.dart';
import 'package:portfolio/Models/device_model.dart';
import 'package:portfolio/Models/education_model.dart';
import 'package:portfolio/Models/javaFullStackProjectModel.dart';
import 'package:portfolio/Models/project_model.dart';
import 'package:portfolio/Models/select_project_model.dart';
import 'package:portfolio/Models/skill_model.dart';
import 'package:portfolio/miniProjects/about.dart';
import 'package:portfolio/miniProjects/education.dart';


import 'package:portfolio/miniProjects/experience.dart';
import 'package:portfolio/miniProjects/javaProject.dart';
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
  title: "IntelliShope (AI E-Commerce Web App)",
   techStack: [
    // Frontend
    "React 19",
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

    // AI & Payments
    "Google Gemini API",
    "Razorpay",

    // Observability & DevOps
    "Spring Boot Admin",
    "Zipkin (Distributed Tracing)",
    "Docker"
  ],

  gitHubRepoFrontEnd:"https://github.com/atharvajagtap112/IntelliShopy",
  gitHubRepoBackEnd: "https://github.com/atharvajagtap112/IntelliShopy",
  description: 
    "Production-ready AI-powered e-commerce platform built using a microservices architecture. "
    "Features AI-driven product search with Gemini API, event-driven order processing using Kafka, "
    "Redis caching for high performance, secure JWT-based authentication, and end-to-end observability.",
  deploymentLink: "https://intellishopy.vercel.app",
 
  bulletPoints: [
    "Designed and developed a scalable microservices-based e-commerce platform using Spring Boot and Spring Cloud.",
    "Implemented AI-powered natural language product search using Google Gemini API.",
    "Built an event-driven architecture with Apache Kafka for asynchronous order confirmation emails.",
    "Integrated Redis caching (cache-aside pattern) to reduce database load and improve API latency by ~70%.",
    "Secured APIs using JWT-based stateless authentication with Spring Security.",
    "Implemented Razorpay payment gateway with payment verification and callback handling.",
    "Developed API Gateway with Spring Cloud Gateway and service discovery using Eureka Server.",
    "Added centralized monitoring using Spring Boot Admin and distributed tracing with Zipkin.",
    "Containerized backend services using Docker for consistent local and production deployments."
  ],
  videoLink: "https://www.linkedin.com/feed/update/urn:li:activity:7346956429271957505/?originTrackingId=aN0oUmhXQUi2a2sLSOR2Kg%3D%3D",
  color: const Color(0xFF00D4FF), // Cyan liquid glass
),

JavaFullStackProjectModel(
  title: "Axilink - Wireless Motion-Controlled Mouse & Screen Mirroring App",
  techStack: [
    "Flutter",
    "Spring Boot",
    "Python",
    "WebSocket",
    "STOMP",
    "PyAutoGUI",
    "Tkinter",
    "mss"
  ],
  gitHubRepoFrontEnd: "https://github.com/atharvajagtap112/Axilink",

  gitHubRepoBackEnd: "https://github.com/atharvajagtap112/Axilink",
   


  description: "A full-stack system that turns a smartphone into a wireless desktop controller, offering two main options: motion-based cursor control and real-time screen mirroring with touch interaction, built for modularity, low-latency, and secure multi-device sessions.",
  deploymentLink: "",
  bulletPoints: [
    "Feature 1 – Motion-Based Cursor Control: Use the phone's gyroscope to move the desktop cursor with natural mouse actions (tap = left click, double tap = double click, hold = right click, swipe = scroll).",
    "Feature 2 – Screen Mirroring with Touch Control: Real-time mirroring of the desktop screen with adaptive quality, touch-based interaction, and a draggable transparent keyboard for typing.",
    "Secure Connectivity: Devices connect via QR code scan or manual 4-digit code, each routed to isolated sessions through Spring Boot and STOMP messaging.",
    "Developed a modular cross-platform system using Flutter frontend, Spring Boot backend (WebSocket/STOMP), and Python desktop client (PyAutoGUI, mss, Tkinter) for smooth, low-latency performance.",
    "Implemented dynamic JPEG compression for efficient screen streaming and optimized touch responsiveness for both mouse and keyboard interactions."
  ],
  videoLink: "https://www.youtube.com/watch?v=ZEW6J93Af1g",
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
    svgPath: "assets/images/cloudRed.svg",
    color: Colors.yellowAccent,
    gradient: const LinearGradient(
      begin: Alignment.bottomLeft,
      // transform: Grad,
      end: Alignment.topRight,
      colors: [Colors.yellowAccent, Colors.deepOrange],
    ),
  ),
  ColorModel(
    svgPath: "assets/images/cloudyBlue.svg",
    color: Colors.blue,
    gradient: const LinearGradient(
      begin: Alignment.topLeft,
      colors: [Colors.blue, Colors.black45],
    ),
  ),
  ColorModel(
      svgPath: "assets/images/cloudyBlue.svg",
      color: const Color(0xff00d6ca),
      gradient: const LinearGradient(
        colors: [Color(0xff00ebd5), Color(0xff293474)],
        stops: [0, 1],
        begin: Alignment.bottomRight,
        end: Alignment.topLeft,
      )),
  ColorModel(
    svgPath: "assets/images/cloudyBlue.svg",
    color: const Color(0xff123cd1),
    gradient: const LinearGradient(
      begin: Alignment.topLeft,
      end: Alignment(-0.31, 0.95),
      colors: [Color(0xFF1042F4), Color(0x00203EA6)],
    ),
  ),
  ColorModel(
    svgPath: "assets/images/cloudyBlue.svg",
    color: Colors.purple,
    gradient: const LinearGradient(
      colors: [Color(0xffc95edb), Colors.black12],
      stops: [0, 1],
      begin: Alignment.topLeft,
      end: Alignment.bottomRight,
    ),
  ),
  ColorModel(
    svgPath: "assets/images/cloudyBlue.svg",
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

List<SkillsModel> skills = [
  SkillsModel(skillName: "Flutter", colors: Colors.blue),
  SkillsModel(skillName: "Firebase", colors: Colors.orange),
  SkillsModel(skillName: "MySQL", colors: Colors.teal),
  SkillsModel(skillName: "Spring Boot", colors: Colors.green),
  SkillsModel(skillName: "React", colors: Colors.pink),
  SkillsModel(skillName: "JWT", colors: Colors.cyan),
  SkillsModel(skillName: "Spring Security", colors: Colors.purple),
  SkillsModel(skillName: "Swagger", colors: Colors.red),
  SkillsModel(skillName: "Microservices", colors: Colors.indigo),
  SkillsModel(skillName: "Junit", colors: Colors.deepOrange),
  SkillsModel(skillName: "Mockito", colors: Colors.blueGrey),
  SkillsModel(skillName: "Spring", colors: Colors.brown),
  SkillsModel(skillName: "Docker", colors: Colors.lightBlue),
  SkillsModel(skillName: "Kafka", colors: Colors.deepPurple),
  SkillsModel(skillName: "Github", colors: Colors.amber),
  SkillsModel(skillName: "Getx", colors: Colors.lime),
  SkillsModel(skillName: "Get Storage", colors: Colors.pinkAccent),
  SkillsModel(skillName: "Dart", colors: Colors.lightGreen),
  SkillsModel(skillName: "Provider", colors: Colors.cyanAccent),
  SkillsModel(skillName: "Riverpod", colors: Colors.deepOrangeAccent),
  SkillsModel(skillName: "Python", colors: Colors.greenAccent),
  SkillsModel(skillName: "Java", colors: Colors.indigoAccent),
  SkillsModel(skillName: "REST API", colors: Colors.orangeAccent),
  SkillsModel(skillName: "C++", colors: Colors.redAccent),
  SkillsModel(skillName: "Git", colors: Colors.black),
  SkillsModel(skillName: "Blender", colors: Colors.purpleAccent),
  SkillsModel(skillName: "Figma", colors: Colors.blueAccent),
  SkillsModel(skillName: "FLutter Flow", colors: Colors.tealAccent),
];



 
 final  List<AppModel> apps = [
  AppModel(
      title: "About",
      color: const Color(0xFF0A1930),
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
      icon: FontAwesomeIcons.idBadge,
      screen: const Experience()
      ),
  AppModel(
    title: "Education",
    color: Colors.white,
    icon: FontAwesomeIcons.edge,
   screen: const Education(),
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



List<SkillsModel> languages = [
   SkillsModel(skillName: "English", colors: Colors.blueGrey),
  SkillsModel(skillName: "Marathi", colors: Colors.orange),
  SkillsModel(skillName: "Hindi", colors: Colors.black),
 
];

 const  String youtubeChannel = "https://www.youtube.com/@DsaWithAJ";
const  String linkedIn = "https://www.linkedin.com/in/atharva-jagtap112/";
const  String github = "https://github.com/atharvajagtap112";
const  String twitter = "https://x.com/heyatharva_";

const  String resumeLink =
    "https://drive.google.com/drive/folders/1xOotBsa7jgXAPO0yqfTWG1wiozO3zUYy?usp=sharing";
const  String email = "atharvacjagtap2005@gmail.com";
 const String introduction =
"Hi, I’m Atharva Jagtap, a second-year Computer Science student. My passion for tech began in childhood, driving me to pursue engineering. In my first year, I built a strong foundation in DSA, solving 200+ LeetCode problems. In my second year, I ventured into Android development with Flutter, creating projects like an e-commerce app integrated with Razorpay. Over time, I transitioned into full-stack development, working with technologies like Spring Boot, React, Spring Security, and Microservices to build scalable web applications. Beyond coding, I enjoy drawing, photography, and gaming. For me, tech is more than a career—it's a way to create, solve, and innovate.";







const  String gmail =
    "https://play.google.com/store/apps/developer?id=AppyMonk";


 