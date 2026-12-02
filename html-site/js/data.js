// All portfolio content in one place. Edit here; every screen reads from it.

export const LINKS = {
  youtube: 'https://www.youtube.com/@DsaWithAJ',
  linkedin: 'https://www.linkedin.com/in/atharva-jagtap112/',
  github: 'https://github.com/atharvajagtap112',
  twitter: 'https://x.com/heyatharva_',
  resume: 'https://drive.google.com/drive/folders/1xOotBsa7jgXAPO0yqfTWG1wiozO3zUYy?usp=sharing',
  leetcode: 'https://leetcode.com/u/_Heyatharva/',
  cloud: 'https://www.cloudskillsboost.google/public_profiles/9dc23324-2a17-4c98-a86a-a056bac3d7ac',
  playStore: 'https://play.google.com/store/apps/developer?id=Atharva+Jagtap',
  leetStreak: 'https://play.google.com/store/apps/details?id=com.atharva.leetcode_streak',
};
export const EMAIL = 'atharvacjagtap2005@gmail.com';
export const GMAIL_COMPOSE = `https://mail.google.com/mail/?view=cm&fs=1&to=${EMAIL}`;
export const GITHUB_USER = 'atharvajagtap112';
export const LEETCODE_USER = '_Heyatharva';
export const LEETCODE_PROXY = 'https://leetcode-proxy.atharvacjagtap2005.workers.dev';

// ---------------------------------------------------------------- palettes
// Flutter LinearGradient semantics: begin/end are Alignments (-1..1 on each
// axis of the painted box). Defaults: begin centerLeft, end centerRight.
// `darkSky` = moon + stars, otherwise sun.
export const PALETTES = [
  { color: '#FFFF00', darkSky: false, begin: [-1, 1], end: [1, -1],
    colors: ['#FFFF00', '#FF5722'] },
  { color: '#2196F3', darkSky: true, begin: [-1, -1], end: [1, 0],
    colors: ['#2196F3', 'rgba(0,0,0,0.45)'] },
  { color: '#00D6CA', darkSky: true, begin: [1, 1], end: [-1, -1],
    colors: ['#00EBD5', '#293474'], stops: [0, 1] },
  { color: '#123CD1', darkSky: false, begin: [-1, -1], end: [-0.31, 0.95],
    colors: ['#1042F4', 'rgba(32,62,166,0)'] },
  { color: '#9C27B0', darkSky: true, begin: [-1, -1], end: [1, 1],
    colors: ['#C95EDB', 'rgba(0,0,0,0.12)'], stops: [0, 1] },
  { color: '#F35A32', darkSky: true, begin: [-1, 1], end: [1, -1],
    colors: ['#3F51B5', '#FF5722'] },
];

/** First impression matches the visitor's clock. */
export function paletteIndexForLocalHour() {
  const h = new Date().getHours();
  if (h >= 5 && h < 8) return 0;   // warm sunrise
  if (h >= 8 && h < 16) return 3;  // vivid blue day
  if (h >= 16 && h < 19) return 5; // indigo/orange sunset
  if (h >= 19 && h < 23) return 4; // purple evening
  return 1;                        // deep night
}

// ---------------------------------------------------------------- projects
export const JAVA_PROJECTS = [
  {
    title: 'MeetSpace — AI-Powered Video Conferencing Platform',
    tech: ['Spring Boot', 'React', 'LiveKit SFU', 'WebRTC', 'MySQL', 'STOMP WebSocket', 'Redux', 'Whisper AI', 'Gemini AI', 'JWT'],
    repoFront: 'https://github.com/atharvajagtap112/Video--Conferencing-Platform-',
    repoBack: '',
    description: 'MeetSpace is a full-stack AI-powered video conferencing platform built as a Google Meet/Zoom alternative. It enables secure real-time communication using LiveKit SFU for WebRTC media streaming and STOMP WebSocket for signaling. The platform includes browser-based meeting recording, AI-generated meeting summaries, dual JWT authentication, and collaborative features for seamless online meetings.',
    live: '',
    bullets: [
      'Built a scalable video conferencing platform using LiveKit SFU for WebRTC media streaming and STOMP WebSocket for real-time signaling.',
      'Implemented browser-based meeting recording with AI-powered post-meeting transcription using Whisper AI and automatic meeting summarization with Gemini AI.',
      'Developed secure dual JWT authentication for both REST APIs and WebSocket connections to ensure authenticated real-time communication.',
      'Integrated collaboration features including dynamic video grid, screen sharing, in-meeting chat, hand raise, and participant management.',
      'Used pessimistic database locking to handle concurrent meeting operations and maintain data consistency.',
      'Designed meeting history with automatic storage of recordings, transcripts, AI-generated summaries, and participant details for future reference.',
      'Built a responsive React frontend with Redux for efficient state management and a seamless real-time meeting experience.',
    ],
    video: '',
    color: '#10B981',
  },
  {
    title: 'IntelliShopy (AI-Powered E-Commerce Web App)',
    tech: ['React', 'Redux', 'React Router', 'Tailwind CSS', 'Material UI', 'Spring Boot 3', 'Spring Security', 'JWT Authentication', 'Spring Cloud Gateway', 'Eureka Service Registry', 'Microservices Architecture', 'MySQL', 'Redis', 'Apache Kafka', 'Google Gemini API (Semantic Search)', 'Python', 'FastAPI', 'CLIP (Image Embeddings)', 'FAISS (Vector Similarity Search)', 'PyTorch', 'Razorpay', 'Spring Boot Admin', 'Zipkin (Distributed Tracing)', 'Docker'],
    repoFront: 'https://github.com/atharvajagtap112/IntelliShopy',
    repoBack: 'https://github.com/atharvajagtap112/IntelliShopy',
    description: 'Production-ready AI-powered e-commerce platform built using a microservices architecture. Supports semantic text-based product search using Google Gemini API and image-based visual search using CLIP embeddings and FAISS vector similarity. Features event-driven order processing with Kafka, Redis caching for high performance, secure JWT-based authentication, and full system observability.',
    live: 'https://intellishopy.vercel.app',
    bullets: [
      'Architected a scalable microservices-based e-commerce platform using Spring Boot, Spring Cloud Gateway, and Eureka service discovery.',
      'Implemented AI-driven product discovery, combining semantic text search using Gemini and image-based visual search using CLIP and FAISS.',
      'Designed and deployed a Python-based ML microservice using FastAPI for image embedding generation and vector similarity search.',
      'Built an event-driven architecture with Apache Kafka for asynchronous order confirmation and email notifications.',
      'Optimized performance using Redis cache-aside strategy, reducing database latency by approximately 70%.',
      'Secured backend APIs with JWT-based stateless authentication using Spring Security.',
      'Integrated Razorpay payment gateway with payment verification and callback handling.',
      'Enabled centralized monitoring with Spring Boot Admin and distributed tracing using Zipkin.',
      'Containerized backend and ML services using Docker for consistent local and production deployments.',
    ],
    video: '',
    color: '#00D4FF',
  },
  {
    title: 'Axilink — AI-Powered Wireless Motion-Controlled Mouse & Screen Mirroring App',
    tech: ['Flutter', 'Spring Boot', 'Python', 'WebSocket', 'STOMP', 'PyAutoGUI', 'Tkinter', 'mss', 'Azure Speech-to-Text', 'Azure Computer Vision (Read API)'],
    repoFront: 'https://github.com/atharvajagtap112/Axilink',
    repoBack: 'https://github.com/atharvajagtap112/Axilink',
    description: 'Axilink is an AI-powered cross-platform system that transforms a smartphone into a wireless desktop controller. It offers two interaction modes: motion-based cursor control using the phone’s gyroscope, and real-time screen mirroring with touch interaction. The platform integrates Azure AI services for voice-based commands and OCR, enabling hands-free control and text extraction from non-selectable desktop content, all optimized for low latency and secure multi-device sessions.',
    live: '',
    bullets: [
      'Motion Control Mode: Hands-free desktop navigation using smartphone gyroscope with natural mouse actions (tap = left click, double tap = double click, hold = right click, swipe = scroll), plus a dedicated keyboard for typing.',
      'Screen Mirroring Mode: Real-time desktop screen streaming to mobile with adaptive quality, precise touch interaction, and a draggable transparent on-screen keyboard that does not block content.',
      'AI Voice Control: Integrated Azure Speech-to-Text to execute desktop commands such as click, scroll, type, backspace, enter, and navigation through voice input.',
      'AI Text Extraction (OCR): Uses Azure Computer Vision (Read API) to extract and copy text from screenshots, PDFs, images, and non-selectable UI elements during screen mirroring.',
      'Secure Session-Based Connectivity: Device pairing via QR code or 4-digit code, with each session isolated using Spring Boot and STOMP-based WebSocket topics.',
      'Built a modular architecture using Flutter (mobile), Spring Boot (backend relay), and Python (desktop client) to ensure low-latency, real-time synchronization across devices.',
      'Optimized screen streaming with dynamic JPEG compression and efficient input handling for smooth cursor movement, touch clicks, scrolling, and keyboard input.',
    ],
    video: 'https://www.youtube.com/watch?v=jjw0VxjGHvM',
    color: '#6C63FF',
  },
  {
    title: 'Drive Clone',
    tech: ['Spring Boot', 'React', 'MySQL', 'REST API', 'Multipart'],
    repoFront: 'https://github.com/atharvajagtap112/Drive-FE',
    repoBack: 'https://github.com/atharvajagtap112/Drive-BE',
    description: 'A Drive-like file storage system with REST APIs for uploading, listing, downloading, and deleting files, with metadata stored in MySQL and files stored locally.',
    live: '',
    bullets: [
      'Developed a Drive-like file storage system using Spring Boot and React with MySQL for storing file metadata and paths.',
      'Implemented REST APIs for uploading, listing, downloading, and deleting files efficiently.',
      'Used Multipart handling in Spring Boot to manage file uploads and storage in a local directory.',
      'Integrated React frontend for seamless file management and interaction with backend APIs.',
    ],
    video: '',
    color: '#4CAF50',
  },
];

export const FLUTTER_PROJECTS = [
  {
    title: 'T Store ( E-Commerce App )',
    tech: ['Flutter', 'Firebase', 'Getx', 'Get Storage'],
    repo: 'https://github.com/atharvajagtap112/TStore',
    description: 'T Store is a fully functional e-commerce app built using Flutter, featuring Razorpay integration for secure payments.',
    video: 'https://youtu.be/zS_XR773M0g?si=6yxSOO-HV1xmuRUR',
    bullets: [
      'Onboarding Screens: Showcased during the first launch for new users.',
      'Authentication: Supports Google sign-in and email/password login using Firebase.',
      'Wishlist and Cart: Products are stored locally using get_storage: ^2.1.1 for quick access.',
      'Dynamic UI: Fully supports both light mode and dark mode.',
      'Secure Payments: Integrated with Razorpay for secure transactions.',
      'Reviews and Ratings: Users can add reviews and upload product images post-delivery.',
      'Responsive Design: Optimized for various screen sizes using Flutter.',
    ],
  },
  {
    title: 'Fee Tracker App',
    tech: ['Flutter', 'Firebase', 'Get Storage'],
    repo: 'https://github.com/atharvajagtap112/Fee-Tracker-App',
    description: 'I developed a fee tracker app that is currently being used by a tuition teacher. She uses the app to track student fees, which automatically reset on a specified date and mark all fees as unpaid for the next cycle, making fee management more efficient.',
    video: '',
    bullets: [
      'I developed a fee tracker app that is currently being used by a tuition teacher.',
      'She uses the app to track student fees, which automatically reset on a specified date and mark all fees as unpaid for the next cycle, making fee management more efficient.',
    ],
  },
  {
    title: 'Meals App',
    tech: ['Flutter', 'Firebase', 'Riverpod'],
    repo: 'https://github.com/atharvajagtap112/meals_app',
    description: 'Created a Flutter app that provides a list of meal recipes, featuring animations, favorite meal options, and custom filters for personalized meal recommendations',
    video: 'https://www.linkedin.com/posts/atharva-jagtap112_flutterdev-mobiledevelopment-uxdesign-activity-7233503251290087424-5Mq0?utm_source=share&utm_medium=member_desktop',
    bullets: [
      'This app goes beyond just listing meals, offering a rich user experience.',
      "It includes smooth animations that enhance the app's visual appeal.",
      'A customizable drawer has been added for seamless navigation.',
      'The smart filtering system tailors the meal list based on user preferences.',
      'A favoriting feature allows users to save and quickly access their top picks.',
    ],
  },
  {
    title: 'Chat App',
    tech: ['Flutter', 'Firebase'],
    repo: 'https://github.com/atharvajagtap112/chat_app',
    description: 'Developed a chat application with user authentication using Firebase, enabling, real-time messaging and secure data storage.',
    video: '',
    bullets: [
      'Developed a chat application with user authentication using Firebase.',
      'Enabled real-time messaging for seamless communication.',
      'Implemented secure data storage to protect user information.',
    ],
  },
];

// -------------------------------------------------------------- experience
export const EXPERIENCE = [
  {
    color: '#2196F3', location: 'Remote', title: 'Full Stack Developer Intern',
    company: 'Binex Solutions', start: 'Feb 2026', end: 'Present',
    bullets: [
      'Developing cross platform mobile and web applications using React Native and React.',
      'Integrating AI powered features and backend services to enhance application functionality and user experience.',
    ],
  },
  {
    color: '#4CAF50', location: 'Remote-BLR', title: 'Flutter Developer Intern',
    company: 'WOLFPACK INTELLIGENCE LLP ', start: 'Feb 2025', end: 'May 2025',
    bullets: [
      'Completed a 3-month internship as a Flutter Developer at Wolfpack Intelligence LLP.',
      'Developed and implemented responsive UI screens using Flutter based on design specifications.',
      'Integrated Firebase for real-time data storage and retrieval across the application.',
      'Implemented Firebase Authentication for secure user login via phone number verification.',
      'Gained hands-on experience in writing clean, maintainable, and scalable Dart code.',
      'Improved skills in UI/UX design thinking, state management, and backend integration.',
    ],
  },
  {
    color: '#2196F3', location: 'Pune', title: 'Android Coordinator',
    company: 'Google Developer Student Clubs', start: 'Sept 2024', end: 'Oct 2026',
    bullets: ['Collaboration and guiding peers on tools and frameworks.'],
  },
  {
    color: '#FF5252', location: 'Pune', title: 'Coordinator',
    company: 'Competitive Programming and Mentorship Club.', start: 'Sept 2023', end: 'June 2025',
    bullets: [
      '- Assisting students in developing their problem-solving skills and coding abilities.',
      '- Leet Code, Hacker Rank, Java.',
    ],
  },
];

// --------------------------------------------------------------- education
export const EDUCATION = [
  {
    color: '#F44336', location: 'Pune, MAHARASHTRA', title: 'Computer Engineering',
    company: 'D.Y. Patil College of Engineering, Akurdi', start: 'June 2023', end: 'Present',
    bullets: ['Final year of BE in Computer Engineering, graduating in 2027.'],
    grade: '8.9 CGPA',
  },
  {
    color: '#2196F3', location: 'Pune, MAHARASHTRA', title: 'Higher Secondary Education (HSC)',
    company: 'Shree Samarth Jr college Pune', start: 'June 2021', end: 'March 2023',
    bullets: ['Completed HSC with a score of 76%.'],
    grade: '76%',
  },
  {
    color: '#9C27B0', location: 'Pune, MAHARASHTRA', title: 'Secondary School Education (SSC)',
    company: 'Priyadarshini English Medium School', start: 'June 2020', end: 'March 2021',
    bullets: ['Completed SSC with a score of 72%.'],
    grade: '72%',
  },
];

// ------------------------------------------------------------ achievements
export const ACHIEVEMENTS = [
  {
    title: 'InnovateX Hackathon', date: 'March 2026', rank: 1, project: 'Axilink',
    description: 'Axilink again, taken back out for a different brief — the same smartphone-controlled desktop, approached from a new angle.',
    prize: '₹25,000',
  },
  {
    title: 'TechSprint Hackathon', date: 'Jan 2026', rank: 1, org: 'Google Developer Groups', project: 'Axilink',
    description: 'A desktop you drive from your phone, with interactive screen mirroring between the two.',
  },
  {
    title: 'Project-Based Competition', date: 'April 2025', rank: 3, project: 'Campus Connect',
    description: "One app for every club's events on campus, plus college news and anonymous student chat.",
  },
];

// ------------------------------------------------------------------ skills
// Tier 1 = primary, tier 2 = hands-on, tier 3 = shipped with.
export const SKILLS = [
  ['Flutter', 1, 'client'], ['Dart', 1, 'client'], ['Java', 1, 'server'],
  ['Spring Boot', 1, 'server'], ['React', 1, 'client'], ['Microservices', 1, 'server'],
  ['Spring Security', 2, 'server'], ['REST API', 2, 'server'], ['JWT', 2, 'server'],
  ['MySQL', 2, 'data'], ['Firebase', 2, 'data'], ['Kafka', 2, 'data'],
  ['Docker', 2, 'tooling'], ['Riverpod', 2, 'client'], ['Python', 2, 'languages'],
  ['Provider', 3, 'client'], ['GetX', 3, 'client'], ['Get Storage', 3, 'client'],
  ['FlutterFlow', 3, 'client'], ['Spring', 3, 'server'], ['Junit', 3, 'tooling'],
  ['Mockito', 3, 'tooling'], ['Swagger', 3, 'tooling'], ['Git', 3, 'tooling'],
  ['Github', 3, 'tooling'], ['C++', 3, 'languages'], ['Figma', 3, 'design'],
  ['Blender', 3, 'design'],
].map(([name, tier, group]) => ({ name, tier, group }));

export const LANGUAGES = ['English', 'Marathi', 'Hindi'];

// -------------------------------------------------------------------- apps
// Each app either opens a screen inside the phone (`screen`) or a link.
export const APPS = [
  { title: 'About', bg: '#0B0B10', icon: 'person', screen: 'about' },
  { title: 'Skills', bg: '#0A1930', asset: 'skill.svg', screen: 'skills' },
  { title: 'Youtube', asset: 'youtube.svg', link: LINKS.youtube },
  { title: 'LinkedIn', asset: 'linkedin.svg', link: LINKS.linkedin },
  { title: 'X', asset: 'x.svg', link: LINKS.twitter },
  { title: 'Experience', bg: '#110B2B', icon: 'badge', screen: 'experience' },
  { title: 'Education', bg: '#FFFFFF', icon: 'school', screen: 'education', immersive: true },
  { title: 'Achievements', bg: '#101014', asset: 'achievement.svg', screen: 'achievements' },
  { title: 'Terminal', bg: '#0D1117', icon: 'terminal', screen: 'terminal' },
  { title: 'Dev Stats', bg: '#0D1117', icon: 'insights', screen: 'devstats' },
  { title: 'Github', asset: 'github.svg', link: LINKS.github },
  { title: 'Resume', asset: 'resume.svg', link: LINKS.resume },
  { title: 'Gmail', asset: 'gmail.svg', link: GMAIL_COMPOSE },
  { title: 'Projects', bg: '#090E1A', asset: 'project.svg', screen: 'projects' },
  { title: 'LeetCode', asset: 'leetcode.svg', link: LINKS.leetcode },
  { title: 'Cloud', asset: 'google-cloud-icon.svg', link: LINKS.cloud },
  { title: 'Play Store', asset: 'play.svg', link: LINKS.playStore },
  { title: 'LeetStreak', asset: 'leetstreak.png', link: LINKS.leetStreak },
];
