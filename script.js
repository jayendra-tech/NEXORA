/* ==========================================
   NEXORA 3.0
   COMPLETE JAVASCRIPT ENGINE
   ========================================== */

"use strict";

/* ==========================================
   1. STORAGE SYSTEM
   ========================================== */

const STORAGE = {
  session: "nexora_session",
  setup: "nexora_setup",
  xp: "nexora_xp",
  profile: "nexora_profile",
  theme: "nexora_theme",
  language: "nexora_language",
  country: "nexora_country",
  notifications: "nexora_notifications",
  completed: "nexora_completed",
  games: "nexora_games",
  ideas: "nexora_ideas",
  challenges: "nexora_challenges",
  achievements: "nexora_achievements"
};

function getData(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : JSON.parse(value);
  } catch {
    return fallback;
  }
}

function saveData(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    showMessage("Storage is full or unavailable.");
    return false;
  }
}

function showMessage(message) {
  alert(message);
}


/* ==========================================
   2. GLOBAL STATE
   ========================================== */

let currentPage = "welcome";
let currentLesson = null;
let currentGame = null;
let currentGameScore = 0;
let currentGameQuestion = 0;

let xpData = getData(STORAGE.xp, {
  total: 0,
  history: []
});

let profileData = getData(STORAGE.profile, {
  nickname: "Explorer",
  photo: "",
  avatar: "👤"
});

let completedItems = getData(STORAGE.completed, []);
let gameData = getData(STORAGE.games, {
  played: 0,
  best: 0,
  history: []
});

let ideasData = getData(STORAGE.ideas, []);
let challengeData = getData(STORAGE.challenges, {});
let achievementData = getData(STORAGE.achievements, []);


/* ==========================================
   3. SAFE ELEMENT HELPERS
   ========================================== */

function $(id) {
  return document.getElementById(id);
}

function setText(id, value) {
  const element = $(id);
  if (element) element.textContent = value;
}

function setHTML(id, value) {
  const element = $(id);
  if (element) element.innerHTML = value;
}

function getValue(id) {
  return $(id) ? $(id).value.trim() : "";
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}


/* ==========================================
   4. SPLASH SCREEN
   ========================================== */

function startSplash() {
  const splash = $("splash");
  const app = $("app");
  const header = $("header");
  const footer = $("footer");

  if (!splash) return;

  if (app) app.classList.add("hidden");
  if (header) header.classList.add("hidden");
  if (footer) footer.classList.add("hidden");

  const session = getData(STORAGE.session, null);

  setTimeout(() => {
    const core = document.querySelector(".splash-core");
    const welcome = document.querySelector(".splash-welcome");

    if (core) core.classList.add("hidden");
    if (welcome) welcome.classList.remove("hidden");

    setTimeout(() => {
      splash.classList.add("hidden");

      if (session && session.active) {
        revealApp();
        showPage("home");
      } else if (getData(STORAGE.setup, false)) {
        revealApp();
        showPage("login");
      } else {
        revealApp();
        showPage("welcome");
      }

    }, 1200);

  }, 1200);
}

function revealApp() {
  $("app")?.classList.remove("hidden");
  $("header")?.classList.remove("hidden");
  $("footer")?.classList.remove("hidden");
}


/* ==========================================
   5. NAVIGATION
   ========================================== */

function showPage(page) {
  const pages = document.querySelectorAll(".page");

  const target = $(page);

  if (!target) return;

  pages.forEach(section => {
    section.classList.add("hidden");
  });

  target.classList.remove("hidden");

  currentPage = page;

  document.querySelectorAll(".bottom-nav button").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === page
    );
  });

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });

  if (page === "home") updateDashboard();
  if (page === "profile") updateProfile();
  if (page === "brain") updateBrainStats();
  if (page === "ai") loadAIGlossary();
  if (page === "space") loadSpaceDictionary();
  if (page === "learning") loadLearningTopics();
}


/* ==========================================
   6. SETUP AND GUEST LOGIN
   ========================================== */

function saveSetup() {
  const country = getValue("country");
  const language = getValue("language");

  if (!country) {
    showMessage("Please select your country.");
    return;
  }

  saveData(STORAGE.country, country);
  saveData(STORAGE.language, language);
  saveData(STORAGE.setup, true);

  showPage("login");
}

function showAuthNotice() {
  showMessage(
    "Google Login and Mobile OTP are not connected yet. " +
    "Secure authentication requires backend configuration."
  );
}

function enterGuest() {
  saveData(STORAGE.session, {
    active: true,
    type: "guest",
    created: new Date().toISOString()
  });

  showPage("home");
  updateDashboard();
  showMessage("Welcome to NEXORA! Your journey begins now.");
}

function logout() {
  if (!confirm("Do you want to end your current session?")) {
    return;
  }

  saveData(STORAGE.session, {
    active: false
  });

  showPage("welcome");
}


/* ==========================================
   7. XP AND LEVEL SYSTEM
   ========================================== */

function getLevel() {
  return Math.floor(xpData.total / 100) + 1;
}

function getLevelProgress() {
  return xpData.total % 100;
}

function awardXP(amount, reason, uniqueID) {
  if (uniqueID && completedItems.includes(uniqueID)) {
    showMessage("You have already earned XP for this activity.");
    return false;
  }

  if (uniqueID) {
    completedItems.push(uniqueID);
    saveData(STORAGE.completed, completedItems);
  }

  xpData.total += amount;

  xpData.history.unshift({
    amount,
    reason,
    date: new Date().toLocaleDateString()
  });

  xpData.history = xpData.history.slice(0, 50);

  saveData(STORAGE.xp, xpData);

  updateXPDisplay();
  checkAchievements();

  showMessage("Congratulations! +" + amount + " XP earned.");

  return true;
}

function updateXPDisplay() {
  const level = getLevel();
  const progress = getLevelProgress();

  setText("home-level", "Level " + level);
  setText("profile-level", "Level " + level);

  setText("home-xp", xpData.total);
  setText("profile-xp", xpData.total);

  setText(
    "home-xp-next",
    progress + " / 100 XP to next level"
  );

  setText(
    "profile-xp-next",
    progress + " / 100 XP to next level"
  );

  const homeBar = $("home-xp-bar");
  const profileBar = $("profile-xp-bar");

  if (homeBar) homeBar.style.width = progress + "%";
  if (profileBar) profileBar.style.width = progress + "%";

  const historyHTML = xpData.history.map(item => `
    <div class="idea-item">
      <strong>+${item.amount} XP</strong>
      <p>${escapeHTML(item.reason)}</p>
      <small>${escapeHTML(item.date)}</small>
    </div>
  `).join("");

  setHTML(
    "xp-history",
    historyHTML || "<p>No XP activity yet.</p>"
  );
}

function updateDashboard() {
  updateXPDisplay();

  setText(
    "home-greeting",
    "Welcome, " + profileData.nickname + "!"
  );

  const today = new Date().toDateString();

  setText(
    "daily-challenge-text",
    challengeData[today]?.home
      ? "Today's challenge completed!"
      : "Discover something new and complete a learning activity today."
  );
}


/* ==========================================
   8. ACHIEVEMENTS
   ========================================== */

const ACHIEVEMENTS = [
  {
    id: "first_xp",
    title: "First Steps",
    description: "Earn your first XP."
  },
  {
    id: "xp_100",
    title: "Rising Explorer",
    description: "Reach 100 XP."
  },
  {
    id: "xp_500",
    title: "Knowledge Seeker",
    description: "Reach 500 XP."
  },
  {
    id: "game_5",
    title: "Brain Trainer",
    description: "Play five games."
  }
];

function checkAchievements() {
  const conditions = {
    first_xp: xpData.total >= 1,
    xp_100: xpData.total >= 100,
    xp_500: xpData.total >= 500,
    game_5: gameData.played >= 5
  };

  ACHIEVEMENTS.forEach(item => {
    if (
      conditions[item.id] &&
      !achievementData.includes(item.id)
    ) {
      achievementData.push(item.id);
      showMessage("Achievement unlocked: " + item.title);
    }
  });

  saveData(STORAGE.achievements, achievementData);

  renderAchievements();
}

function renderAchievements() {
  const html = ACHIEVEMENTS.map(item => {
    const unlocked = achievementData.includes(item.id);

    return `
      <div class="achievement">
        <strong>${unlocked ? "🏆" : "🔒"} ${item.title}</strong>
        <p>${item.description}</p>
      </div>
    `;
  }).join("");

  setHTML("brain-achievements", html);
  setHTML("profile-achievements", html);
}


/* ==========================================
   9. PROFILE SYSTEM
   ========================================== */

function updateProfile() {
  setText("profile-display-name", profileData.nickname);

  const nickname = $("nickname");
  if (nickname) nickname.value = profileData.nickname;

  const photo = $("profile-photo");
  const avatar = $("profile-avatar");

  if (profileData.photo && photo) {
    photo.src = profileData.photo;
    photo.classList.remove("hidden");
    avatar?.classList.add("hidden");
  } else {
    photo?.classList.add("hidden");
    avatar?.classList.remove("hidden");
  }

  updateXPDisplay();
  renderAchievements();
}

function saveNickname() {
  const nickname = getValue("nickname");

  if (!nickname || nickname.length > 24) {
    showMessage("Please enter a nickname of 1–24 characters.");
    return;
  }

  profileData.nickname = nickname;

  saveData(STORAGE.profile, profileData);

  updateProfile();
  updateDashboard();

  setText("profile-message", "Profile updated successfully!");
}


/* ==========================================
   10. PROFILE PHOTO UPLOAD
   ========================================== */

function uploadProfilePhoto(event) {
  const file = event.target.files?.[0];

  if (!file) return;

  const allowed = [
    "image/jpeg",
    "image/png",
    "image/webp"
  ];

  if (!allowed.includes(file.type)) {
    showMessage("Only JPG, PNG and WEBP images are allowed.");
    event.target.value = "";
    return;
  }

  if (file.size > 2 * 1024 * 1024) {
    showMessage("Please choose an image smaller than 2 MB.");
    event.target.value = "";
    return;
  }

  const reader = new FileReader();

  reader.onload = function () {
    const image = new Image();

    image.onload = function () {
      if (
        image.width < 50 ||
        image.height < 50 ||
        image.width > 6000 ||
        image.height > 6000
      ) {
        showMessage("This image has unsupported dimensions.");
        event.target.value = "";
        return;
      }

      const canvas = document.createElement("canvas");
      const maxSize = 400;

      const ratio = Math.min(
        1,
        maxSize / Math.max(image.width, image.height)
      );

      canvas.width = Math.round(image.width * ratio);
      canvas.height = Math.round(image.height * ratio);

      const context = canvas.getContext("2d");

      context.drawImage(
        image,
        0,
        0,
        canvas.width,
        canvas.height
      );

      const optimizedPhoto = canvas.toDataURL(
        "image/jpeg",
        0.75
      );

      profileData.photo = optimizedPhoto;

      if (saveData(STORAGE.profile, profileData)) {
        updateProfile();
        showMessage("Profile photo updated!");
      }

      event.target.value = "";
    };

    image.onerror = function () {
      showMessage("Unable to read this image.");
      event.target.value = "";
    };

    image.src = reader.result;
  };

  reader.onerror = function () {
    showMessage("Unable to load selected image.");
  };

  reader.readAsDataURL(file);
}

function removeProfilePhoto() {
  if (!profileData.photo) {
    showMessage("No profile photo is currently selected.");
    return;
  }

  profileData.photo = "";

  saveData(STORAGE.profile, profileData);
  updateProfile();

  const input = $("profile-photo-input");
  if (input) input.value = "";

  showMessage("Profile photo removed.");
}


/* ==========================================
   11. AI KNOWLEDGE DATABASE
   ========================================== */

const AI_TOPICS = {
  basics: {
    title: "AI Basics",
    content:
      "Artificial Intelligence is a branch of computer science. " +
      "It develops systems that can recognize patterns, process information " +
      "and perform tasks that normally require human intelligence."
  },

  history: {
    title: "History of AI",
    content:
      "The idea of intelligent machines developed over many years. " +
      "The term Artificial Intelligence was introduced in 1956. " +
      "Research has continued to improve AI systems."
  },

  types: {
    title: "Types of AI",
    content:
      "AI can be classified by capabilities and functionality. " +
      "Narrow AI is designed for specific tasks. " +
      "Artificial General Intelligence is a research concept."
  },

  future: {
    title: "Future AI 2047",
    content:
      "AI may help in education, healthcare, scientific research, " +
      "transportation and environmental protection. " +
      "Responsible development and human supervision will remain important."
  },

  uses: {
    title: "AI in Daily Life",
    content:
      "AI is used in translation, navigation, recommendation systems, " +
      "voice recognition, image classification and educational tools."
  },

  responsible: {
    title: "Responsible AI",
    content:
      "Responsible AI should respect privacy, fairness, safety, " +
      "transparency and human rights. AI output should be checked."
  }
};

function openAITopic(topic) {
  const item = AI_TOPICS[topic];

  if (!item) return;

  openContentModal(item.title, item.content);
}

function openAILab(topic) {
  const labs = {
    "machine-learning":
      "Machine Learning helps computers identify patterns from data.",

    robotics:
      "Robotics combines engineering, electronics and computer programming.",

    "neural-networks":
      "Neural networks are computing systems inspired by connections between biological neurons."
  };

  setText("ai-lab-content", labs[topic] || "Topic unavailable.");
}


/* ==========================================
   12. AI LEARNING ASSISTANT
   ========================================== */

function getEducationalAnswer(question, language) {
  const q = question.toLowerCase();

  const answers = [
    {
      keywords: ["artificial intelligence", "what is ai", "ai kya"],
      en: "AI means Artificial Intelligence. It helps computer systems perform tasks such as recognizing patterns and understanding language.",
      hi: "AI का अर्थ Artificial Intelligence है। यह कंप्यूटर को जानकारी समझने, पैटर्न पहचानने और कुछ कार्य करने में सहायता करता है।"
    },
    {
      keywords: ["machine learning", "मशीन लर्निंग"],
      en: "Machine Learning is a field of AI where computers learn patterns from data.",
      hi: "Machine Learning, AI की एक शाखा है जिसमें कंप्यूटर डेटा से पैटर्न सीखते हैं।"
    },
    {
      keywords: ["solar system", "सौर मंडल"],
      en: "The Solar System consists of the Sun, eight planets and many smaller objects.",
      hi: "सौर मंडल में सूर्य, आठ ग्रह और कई छोटे खगोलीय पिंड शामिल हैं।"
    },
    {
      keywords: ["gravity", "गुरुत्वाकर्षण"],
      en: "Gravity is the force of attraction between objects that have mass.",
      hi: "गुरुत्वाकर्षण वह आकर्षण बल है जो द्रव्यमान वाली वस्तुओं के बीच कार्य करता है।"
    },
    {
      keywords: ["photosynthesis", "प्रकाश संश्लेषण"],
      en: "Photosynthesis is the process by which green plants use sunlight, water and carbon dioxide to make food.",
      hi: "प्रकाश संश्लेषण वह प्रक्रिया है जिसमें हरे पौधे सूर्य के प्रकाश, जल और कार्बन डाइऑक्साइड से भोजन बनाते हैं।"
    },
    {
      keywords: ["computer", "कंप्यूटर"],
      en: "A computer is an electronic device that processes data according to instructions.",
      hi: "कंप्यूटर एक इलेक्ट्रॉनिक उपकरण है जो निर्देशों के अनुसार डेटा को संसाधित करता है।"
    }
  ];

  const found = answers.find(item =>
    item.keywords.some(keyword => q.includes(keyword))
  );

  if (found) {
    return language === "hi" ? found.hi : found.en;
  }

  return language === "hi"
    ? "इस विषय के लिए अभी स्थानीय demo में उत्तर उपलब्ध नहीं है। AI Assistant को वास्तविक AI सेवा से जोड़ने पर विस्तृत उत्तर मिल सकेंगे।"
    : "A prepared answer for this topic is not available in the local demo. Connecting a real AI service will enable broader educational answers.";
}

function askAIAssistant() {
  const question = getValue("ai-question");
  const language = getValue("ai-assistant-language") || "en";

  if (!question) {
    showMessage("Please enter a question.");
    return;
  }

  setText(
    "ai-answer",
    getEducationalAnswer(question, language)
  );
}

function askSpaceAssistant() {
  const question = getValue("space-question");

  if (!question) {
    showMessage("Please enter a space question.");
    return;
  }

  setText(
    "space-answer",
    getEducationalAnswer(question, "en")
  );
}

function askLearningAssistant() {
  const question = getValue("learning-question");
  const language = getValue("learning-language") || "en";

  if (!question) {
    showMessage("Please enter a learning question.");
    return;
  }

  setText(
    "learning-answer",
    getEducationalAnswer(question, language)
  );
}


/* ==========================================
   13. AI IMAGE CREATOR
   ========================================== */

function createAIImage() {
  const prompt = getValue("image-prompt");

  if (!prompt) {
    showMessage("Please describe the image you want.");
    return;
  }

  showMessage(
    "AI Image Creator interface is ready. " +
    "Actual image generation requires a connected image service."
  );
}


/* ==========================================
   14. AI GLOSSARY
   ========================================== */

const AI_GLOSSARY = [
  ["Algorithm", "A set of steps used to solve a problem."],
  ["Artificial Intelligence", "Computer systems performing intelligent tasks."],
  ["Automation", "Using technology to perform tasks automatically."],
  ["Chatbot", "A program that communicates with users."],
  ["Data", "Information used for processing."],
  ["Machine Learning", "AI systems learning patterns from data."],
  ["Neural Network", "A computing model inspired by biological neurons."],
  ["Prompt", "An instruction given to an AI system."],
  ["Robotics", "Technology involving the design of robots."],
  ["Training Data", "Data used to train a machine learning model."]
];

function loadAIGlossary() {
  searchAIGlossary();
}

function searchAIGlossary() {
  const query = getValue("ai-glossary-search").toLowerCase();

  const results = AI_GLOSSARY.filter(item =>
    item[0].toLowerCase().includes(query)
  );

  setHTML(
    "ai-glossary-list",
    results.map(item => `
      <div class="idea-item">
        <strong>${escapeHTML(item[0])}</strong>
        <p>${escapeHTML(item[1])}</p>
      </div>
    `).join("") || "<p>No matching terms found.</p>"
  );
}


/* ==========================================
   15. AI FACTS
   ========================================== */

const AI_FACTS = [
  "AI is used in language translation.",
  "Machine Learning can identify patterns in data.",
  "AI can help scientists analyze large datasets.",
  "Robots can use AI to understand their surroundings.",
  "AI systems require careful testing and human oversight."
];

let aiFactIndex = 0;

function nextAIFact() {
  aiFactIndex = (aiFactIndex + 1) % AI_FACTS.length;
  setText("ai-daily-fact", AI_FACTS[aiFactIndex]);
}


/* ==========================================
   16. AI QUIZ
   ========================================== */

const AI_QUESTIONS = [
  {
    q: "What does AI stand for?",
    options: [
      "Artificial Intelligence",
      "Automatic Internet",
      "Advanced Input"
    ],
    answer: 0
  },
  {
    q: "Which field helps computers learn from data?",
    options: [
      "Painting",
      "Machine Learning",
      "Typing"
    ],
    answer: 1
  },
  {
    q: "Which is an example of AI use?",
    options: [
      "Language translation",
      "A wooden table",
      "A paper notebook"
    ],
    answer: 0
  }
];

let aiQuizIndex = 0;
let aiQuizScore = 0;

function startAIQuiz() {
  aiQuizIndex = 0;
  aiQuizScore = 0;
  showAIQuestion();
}

function showAIQuestion() {
  if (aiQuizIndex >= AI_QUESTIONS.length) {
    setHTML(
      "ai-quiz-area",
      `<h3>Quiz Completed!</h3>
       <p>Your score: ${aiQuizScore}/${AI_QUESTIONS.length}</p>`
    );

    if (aiQuizScore > 0) {
      awardXP(5, "AI Quiz", "ai-quiz-completed");
    }

    return;
  }

  const item = AI_QUESTIONS[aiQuizIndex];

  setHTML(
    "ai-quiz-area",
    `<h3>${escapeHTML(item.q)}</h3>` +
    item.options.map((option, index) => `
      <button class="secondary full"
        onclick="answerAIQuiz(${index})">
        ${escapeHTML(option)}
      </button>
    `).join("")
  );
}

function answerAIQuiz(index) {
  if (index === AI_QUESTIONS[aiQuizIndex].answer) {
    aiQuizScore++;
  }

  aiQuizIndex++;
  showAIQuestion();
}


/* ==========================================
   17. SPACE DATABASE
   ========================================== */

const PLANETS = {
  mercury: {
    title: "Mercury",
    content: "Mercury is the closest planet to the Sun and the smallest planet in our solar system."
  },

  venus: {
    title: "Venus",
    content: "Venus is the hottest planet in our solar system."
  },

  earth: {
    title: "Earth",
    content: "Earth is our home planet and the only known world with life."
  },

  mars: {
    title: "Mars",
    content: "Mars is called the Red Planet because of iron-rich dust on its surface."
  },

  jupiter: {
    title: "Jupiter",
    content: "Jupiter is the largest planet in our solar system."
  },

  saturn: {
    title: "Saturn",
    content: "Saturn is famous for its beautiful ring system."
  },

  uranus: {
    title: "Uranus",
    content: "Uranus is an ice giant that rotates on a very tilted axis."
  },

  neptune: {
    title: "Neptune",
    content: "Neptune is a distant ice giant known for powerful winds."
  }
};

function openPlanet(planet) {
  const item = PLANETS[planet];

  if (!item) return;

  openContentModal(item.title, item.content);
}

const SPACE_TOPICS = {
  "sun-moon": "The Sun is a star at the center of our solar system. The Moon is Earth's natural satellite.",
  stars: "Stars are enormous glowing spheres of hot gas that produce energy.",
  galaxies: "Galaxies are huge collections of stars, gas, dust and dark matter.",
  "black-holes": "Black holes are regions of space with extremely strong gravity.",
  nebulae: "Nebulae are large clouds of gas and dust in space.",
  missions: "Space missions help scientists study planets, moons and the wider universe.",
  isro: "ISRO is India's national space agency. It develops satellites, launch vehicles and space missions.",
  nasa: "NASA is the United States space agency. It conducts space exploration and scientific research."
};

function openSpaceTopic(topic) {
  openContentModal(
    topic.replaceAll("-", " ").toUpperCase(),
    SPACE_TOPICS[topic] || "Topic information unavailable."
  );
}


/* ==========================================
   18. SPACE DICTIONARY
   ========================================== */

const SPACE_DICTIONARY = [
  ["Asteroid", "A small rocky object orbiting the Sun."],
  ["Astronaut", "A person trained for spaceflight."],
  ["Comet", "An icy object that can develop a glowing tail."],
  ["Galaxy", "A large system of stars and other cosmic objects."],
  ["Moon", "A natural satellite of a planet."],
  ["Nebula", "A cloud of gas and dust in space."],
  ["Orbit", "The path of one object around another."],
  ["Planet", "A large body orbiting a star."],
  ["Satellite", "An object that orbits another object."],
  ["Star", "A glowing ball of hot gas that produces energy."]
];

function loadSpaceDictionary() {
  searchSpaceDictionary();
}

function searchSpaceDictionary() {
  const query = getValue("space-search").toLowerCase();

  const results = SPACE_DICTIONARY.filter(item =>
    item[0].toLowerCase().includes(query)
  );

  setHTML(
    "space-dictionary-list",
    results.map(item => `
      <div class="idea-item">
        <strong>${escapeHTML(item[0])}</strong>
        <p>${escapeHTML(item[1])}</p>
      </div>
    `).join("") || "<p>No matching terms found.</p>"
  );
}


/* ==========================================
   19. SPACE DAILY CHALLENGE
   ========================================== */

function completeSpaceChallenge() {
  const today = new Date().toDateString();
  const key = "space_" + today;

  if (challengeData[key]) {
    showMessage("Today's Space Challenge is already completed.");
    return;
  }

  challengeData[key] = true;
  saveData(STORAGE.challenges, challengeData);

  awardXP(10, "Space Challenge", key);

  setText(
    "space-daily-challenge",
    "Today's Space Challenge completed!"
  );
}


/* ==========================================
   20. LEARNING ZONE
   ========================================== */

const LESSONS = {
  coding: [
    {
      id: "html-intro",
      title: "Introduction to HTML",
      content: "HTML stands for HyperText Markup Language. It is used to structure web pages."
    },
    {
      id: "css-intro",
      title: "Introduction to CSS",
      content: "CSS is used to style web pages, including colours, spacing and layouts."
    },
    {
      id: "js-intro",
      title: "Introduction to JavaScript",
      content: "JavaScript makes websites interactive and dynamic."
    }
  ],

  science: [
    {
      id: "physics-intro",
      title: "Introduction to Physics",
      content: "Physics is the branch of science that studies matter, energy, motion and forces."
    },
    {
      id: "chemistry-intro",
      title: "Introduction to Chemistry",
      content: "Chemistry studies substances, their properties and the changes they undergo."
    },
    {
      id: "biology-intro",
      title: "Introduction to Biology",
      content: "Biology is the scientific study of living organisms."
    }
  ],

  ai: [
    {
      id: "ai-learning",
      title: "Introduction to AI",
      content: "AI enables computers to perform tasks involving learning, reasoning and pattern recognition."
    }
  ],

  technology: [
    {
      id: "robotics-intro",
      title: "Introduction to Robotics",
      content: "Robotics combines mechanical engineering, electronics and programming."
    },
    {
      id: "electronics-intro",
      title: "Introduction to Electronics",
      content: "Electronics studies circuits and devices that control electrical signals."
    }
  ]
};

function openLearningCategory(category) {
  const select = $("learning-subject");

  if (select) {
    select.value = category;
  }

  loadLearningTopics();
  showPage("learning");
}

function loadLearningTopics() {
  const subject = getValue("learning-subject") || "coding";
  const topics = LESSONS[subject] || [];

  setHTML(
    "learning-topics",
    topics.map(item => `
      <button class="secondary full"
        onclick="openLesson('${item.id}')">
        ${escapeHTML(item.title)}
      </button>
    `).join("")
  );
}

function findLesson(id) {
  return Object.values(LESSONS)
    .flat()
    .find(item => item.id === id);
}

function openLesson(id) {
  const lesson = findLesson(id);

  if (!lesson) return;

  currentLesson = lesson;

  $("lesson-area")?.classList.remove("hidden");

  setText("lesson-title", lesson.title);
  setText("lesson-content", lesson.content);

  $("lesson-area")?.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

function completeCurrentLesson() {
  if (!currentLesson) return;

  awardXP(
    20,
    currentLesson.title,
    "lesson_" + currentLesson.id
  );
}


/* ==========================================
   21. LEARNING DICTIONARY
   ========================================== */

const LEARNING_DICTIONARY = [
  ["Atom", "The basic unit of an element."],
  ["Cell", "The basic structural and functional unit of life."],
  ["Energy", "The ability to do work."],
  ["Force", "A push or pull acting on an object."],
  ["Gravity", "An attractive force between objects with mass."],
  ["Matter", "Anything that has mass and occupies space."],
  ["Motion", "A change in position over time."],
  ["Photosynthesis", "The process by which green plants make food."],
  ["Tissue", "A group of similar cells performing a function."],
  ["Velocity", "Displacement per unit time."]
];

function searchLearningDictionary() {
  const query = getValue("learning-dictionary-search").toLowerCase();

  const results = LEARNING_DICTIONARY.filter(item =>
    item[0].toLowerCase().includes(query)
  );

  setHTML(
    "learning-dictionary-list",
    results.map(item => `
      <div class="idea-item">
        <strong>${escapeHTML(item[0])}</strong>
        <p>${escapeHTML(item[1])}</p>
      </div>
    `).join("") || "<p>No matching terms found.</p>"
  );
}


/* ==========================================
   22. LEARNING QUIZ
   ========================================== */

const LEARNING_QUESTIONS = [
  {
    q: "What does HTML stand for?",
    options: [
      "HyperText Markup Language",
      "High Text Machine Language",
      "Home Tool Markup Language"
    ],
    answer: 0
  },
  {
    q: "What is the basic unit of life?",
    options: ["Atom", "Cell", "Tissue"],
    answer: 1
  },
  {
    q: "Which force attracts objects toward Earth?",
    options: ["Gravity", "Friction", "Magnetism"],
    answer: 0
  }
];

let learningQuizIndex = 0;
let learningQuizScore = 0;

function startLearningQuiz() {
  learningQuizIndex = 0;
  learningQuizScore = 0;
  showLearningQuestion();
}

function showLearningQuestion() {
  if (learningQuizIndex >= LEARNING_QUESTIONS.length) {
    setHTML(
      "learning-quiz-area",
      `<h3>Practice Completed!</h3>
       <p>Score: ${learningQuizScore}/${LEARNING_QUESTIONS.length}</p>`
    );

    if (learningQuizScore > 0) {
      awardXP(5, "Learning Quiz", "learning-quiz-completed");
    }

    return;
  }

  const item = LEARNING_QUESTIONS[learningQuizIndex];

  setHTML(
    "learning-quiz-area",
    `<h3>${escapeHTML(item.q)}</h3>` +
    item.options.map((option, index) => `
      <button class="secondary full"
        onclick="answerLearningQuiz(${index})">
        ${escapeHTML(option)}
      </button>
    `).join("")
  );
}

function answerLearningQuiz(index) {
  if (index === LEARNING_QUESTIONS[learningQuizIndex].answer) {
    learningQuizScore++;
  }

  learningQuizIndex++;
  showLearningQuestion();
}


/* ==========================================
   23. LEARNING DAILY CHALLENGE
   ========================================== */

function completeLearningChallenge() {
  const today = new Date().toDateString();
  const key = "learning_" + today;

  if (challengeData[key]) {
    showMessage("Today's Learning Challenge is already completed.");
    return;
  }

  challengeData[key] = true;
  saveData(STORAGE.challenges, challengeData);

  awardXP(10, "Learning Challenge", key);

  setText(
    "learning-daily-text",
    "Today's Learning Challenge completed!"
  );
}


/* ==========================================
   24. BRAIN ZONE GAMES
   ========================================== */

const GAME_QUESTIONS = {
  quiz: [
    {
      q: "Which planet is the largest?",
      options: ["Earth", "Jupiter", "Mars"],
      answer: 1
    },
    {
      q: "How many planets are in our solar system?",
      options: ["7", "8", "9"],
      answer: 1
    }
  ],

  logic: [
    {
      q: "What comes next: 2, 4, 6, 8, ?",
      options: ["9", "10", "12"],
      answer: 1
    },
    {
      q: "What comes next: 5, 10, 15, 20, ?",
      options: ["22", "25", "30"],
      answer: 1
    }
  ],

  number: [
    {
      q: "What is 12 × 5?",
      options: ["50", "60", "70"],
      answer: 1
    },
    {
      q: "What is 144 ÷ 12?",
      options: ["10", "12", "14"],
      answer: 1
    }
  ],

  word: [
    {
      q: "Which word means the opposite of Ancient?",
      options: ["Modern", "Old", "Historic"],
      answer: 0
    },
    {
      q: "Choose the correct spelling.",
      options: ["Knowlege", "Knowledge", "Knowladge"],
      answer: 1
    }
  ]
};

function startGame(type) {
  currentGame = type;
  currentGameScore = 0;
  currentGameQuestion = 0;

  if (type === "memory") {
    startMemoryGame();
    return;
  }

  $("game-area")?.classList.remove("hidden");

  const titles = {
    quiz: "Quiz Challenge",
    logic: "Logic Puzzle",
    number: "Number Challenge",
    word: "Word Puzzle"
  };

  setText("game-title", titles[type] || "Brain Game");

  showGameQuestion();

  $("game-area")?.scrollIntoView({
    behavior: "smooth"
  });
}

function showGameQuestion() {
  const questions = GAME_QUESTIONS[currentGame];

  if (!questions || currentGameQuestion >= questions.length) {
    finishGame();
    return;
  }

  const item = questions[currentGameQuestion];

  setText("game-question", item.q);
  setText("game-feedback", "");

  setHTML(
    "game-choices",
    item.options.map((option, index) => `
      <button onclick="answerGame(${index})">
        ${escapeHTML(option)}
      </button>
    `).join("")
  );
}

function answerGame(index) {
  const questions = GAME_QUESTIONS[currentGame];
  const item = questions[currentGameQuestion];

  if (index === item.answer) {
    currentGameScore++;
    setText("game-feedback", "Correct answer!");
  } else {
    setText("game-feedback", "Good try! Keep learning.");
  }

  currentGameQuestion++;

  setTimeout(showGameQuestion, 650);
}


/* ==========================================
   25. MEMORY GAME
   ========================================== */

function startMemoryGame() {
  const symbols = ["★", "◆", "●", "▲"];

  currentGame = "memory";
  currentGameScore = 0;
  currentGameQuestion = 0;

  const sequence = [...symbols].sort(() => Math.random() - 0.5);

  $("game-area")?.classList.remove("hidden");

  setText("game-title", "Memory Challenge");
  setText("game-question", "Remember this sequence: " + sequence.join(" "));

  setHTML(
    "game-choices",
    `<button onclick="memoryReady('${sequence.join("")}')">
      I Remember
    </button>`
  );

  $("game-area")?.scrollIntoView({
    behavior: "smooth"
  });
}

function memoryReady(sequence) {
  setText("game-question", "Which sequence did you see?");

  setHTML(
    "game-choices",
    `
      <input id="memory-answer" placeholder="Enter the symbols">
      <button onclick="checkMemory('${sequence}')">
        Submit Answer
      </button>
    `
  );
}

function checkMemory(sequence) {
  const answer = getValue("memory-answer").replace(/\s/g, "");

  currentGameScore = answer === sequence ? 1 : 0;

  finishGame();
}


/* ==========================================
   26. GAME RESULTS
   ========================================== */

function finishGame() {
  const score = currentGameScore;

  gameData.played++;
  gameData.best = Math.max(gameData.best, score);

  gameData.history.unshift({
    game: currentGame,
    score,
    date: new Date().toLocaleDateString()
  });

  gameData.history = gameData.history.slice(0, 30);

  saveData(STORAGE.games, gameData);

  setText("game-question", "Game completed!");
  setText("game-feedback", "Your score: " + score);

  setHTML("game-choices", "");

  awardXP(
    15,
    "Brain Game: " + currentGame,
    null
  );

  updateBrainStats();
  checkAchievements();
}

function closeGame() {
  $("game-area")?.classList.add("hidden");
  currentGame = null;
}

function updateBrainStats() {
  setText("games-played", gameData.played);
  setText("best-score", gameData.best);

  setHTML(
    "game-history",
    gameData.history.map(item => `
      <div class="idea-item">
        <strong>${escapeHTML(item.game)}</strong>
        <p>Score: ${item.score}</p>
        <small>${escapeHTML(item.date)}</small>
      </div>
    `).join("") || "<p>No games played yet.</p>"
  );

  renderAchievements();
}


/* ==========================================
   27. IDEAS BOARD
   ========================================== */

function addIdea() {
  const text = getValue("idea-text");
  const type = getValue("idea-type");

  if (!text) {
    showMessage("Please write something first.");
    return;
  }

  if (text.length > 1000) {
    showMessage("Please keep your entry under 1000 characters.");
    return;
  }

  ideasData.unshift({
    id: Date.now(),
    type,
    text,
    date: new Date().toLocaleDateString()
  });

  if (!saveData(STORAGE.ideas, ideasData)) return;

  $("idea-text").value = "";

  renderIdeas();
}

function renderIdeas() {
  setHTML(
    "idea-list",
    ideasData.map(item => `
      <div class="idea-item">
        <strong>${escapeHTML(item.type)}</strong>
        <p>${escapeHTML(item.text)}</p>
        <small>${escapeHTML(item.date)}</small>
        <button class="outline"
          onclick="deleteIdea(${item.id})">
          Delete
        </button>
      </div>
    `).join("") || "<p>No entries yet.</p>"
  );
}

function deleteIdea(id) {
  ideasData = ideasData.filter(item => item.id !== id);

  saveData(STORAGE.ideas, ideasData);
  renderIdeas();
}


/* ==========================================
   28. DAILY HOME CHALLENGE
   ========================================== */

function completeDailyChallenge() {
  const today = new Date().toDateString();
  const key = "home_" + today;

  if (challengeData[key]) {
    showMessage("Today's challenge is already completed.");
    return;
  }

  challengeData[key] = true;
  saveData(STORAGE.challenges, challengeData);

  awardXP(10, "Daily Challenge", key);

  setText(
    "daily-challenge-text",
    "Today's challenge completed!"
  );
}


/* ==========================================
   29. COMMUNITY PLACEHOLDER
   ========================================== */

function createCommunityPost() {
  showMessage(
    "Community publishing is not available until a secure backend and moderation system are connected."
  );
}


/* ==========================================
   30. CONTENT MODAL
   ========================================== */

function openContentModal(title, content) {
  setText("modal-title", title);
  setText("modal-body", content);

  $("content-modal")?.classList.remove("hidden");
}

function closeContentModal() {
  $("content-modal")?.classList.add("hidden");
}


/* ==========================================
   31. THEME SETTINGS
   ========================================== */

function applyTheme(theme) {
  let actualTheme = theme;

  if (theme === "system") {
    actualTheme = window.matchMedia(
      "(prefers-color-scheme: light)"
    ).matches ? "light" : "dark";
  }

  document.documentElement.dataset.theme = actualTheme;

  saveData(STORAGE.theme, theme);

  const selector = $("theme");

  if (selector) selector.value = theme;
}

function changeTheme(theme) {
  if (!["dark", "light", "system"].includes(theme)) {
    return;
  }

  applyTheme(theme);
}


/* ==========================================
   32. LANGUAGE SETTINGS
   ========================================== */

const TRANSLATIONS = {
  en: {
    "Home": "Home",
    "AI": "AI",
    "Space": "Space",
    "Learn": "Learn",
    "Brain": "Brain"
  },

  hi: {
    "Home": "होम",
    "AI": "एआई",
    "Space": "अंतरिक्ष",
    "Learn": "सीखें",
    "Brain": "दिमाग"
  }
};

function changeLanguage(language) {
  if (!["en", "hi"].includes(language)) return;

  saveData(STORAGE.language, language);

  document.documentElement.lang = language;

  document.querySelectorAll(".bottom-nav small").forEach(label => {
    const original = label.dataset.original || label.textContent;

    label.dataset.original = original;

    label.textContent = TRANSLATIONS[language][original] || original;
  });

  showMessage(
    language === "hi"
      ? "भाषा की प्राथमिकता सेव हो गई। कुछ सामग्री अभी अंग्रेज़ी में हो सकती है।"
      : "Language preference saved. Some content may still be in English."
  );
}


/* ==========================================
   33. COUNTRY SETTINGS
   ========================================== */

function saveSettingsCountry() {
  const country = getValue("settings-country");

  if (!country) {
    showMessage("Please enter your country.");
    return;
  }

  saveData(STORAGE.country, country);
  showMessage("Country preference saved.");
}


/* ==========================================
   34. PRIVACY INFORMATION
   ========================================== */

function showPrivacyInfo() {
  openContentModal(
    "Privacy Information",
    "This preview stores profile information, XP, game scores and learning progress in your browser's local storage. Data does not automatically sync across devices. Avoid storing private information on shared devices."
  );
}


/* ==========================================
   35. NOTIFICATION SETTINGS
   ========================================== */

function saveNotificationSetting(value) {
  saveData(STORAGE.notifications, value);

  if (value === "on") {
    showMessage(
      "Reminder preference saved. Browser notification delivery still requires permission and additional implementation."
    );
  } else {
    showMessage("Daily reminders preference turned off.");
  }
}


/* ==========================================
   36. SETTINGS INITIALIZATION
   ========================================== */

function initializeSettings() {
  const theme = getData(STORAGE.theme, "dark");
  const language = getData(STORAGE.language, "en");
  const country = getData(STORAGE.country, "");

  applyTheme(theme);

  if ($("settings-language")) {
    $("settings-language").value = language;
  }

  if ($("language")) {
    $("language").value = language;
  }

  if ($("settings-country")) {
    $("settings-country").value = country;
  }

  if ($("country")) {
    $("country").value = country;
  }

  if ($("notifications")) {
    $("notifications").value =
      getData(STORAGE.notifications, "off");
  }

  changeLanguage(language);
}


/* ==========================================
   37. SYSTEM THEME DETECTION
   ========================================== */

const systemTheme = window.matchMedia(
  "(prefers-color-scheme: light)"
);

systemTheme.addEventListener?.("change", () => {
  if (getData(STORAGE.theme, "dark") === "system") {
    applyTheme("system");
  }
});


/* ==========================================
   38. INITIALIZE APPLICATION
   ========================================== */

function initializeNexora() {
  updateXPDisplay();
  updateProfile();
  updateBrainStats();
  renderIdeas();
  renderAchievements();

  initializeSettings();

  searchAIGlossary();
  searchSpaceDictionary();
  searchLearningDictionary();

  startSplash();
}


/* ==========================================
   39. KEYBOARD AND MODAL SUPPORT
   ========================================== */

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closeContentModal();
    closeGame();
  }
});

$("content-modal")?.addEventListener("click", event => {
  if (event.target.id === "content-modal") {
    closeContentModal();
  }
});


/* ==========================================
   40. START NEXORA
   ========================================== */

document.addEventListener("DOMContentLoaded", initializeNexora);


/* ==========================================
   END OF NEXORA 3.0 ENGINE
   ========================================== */
