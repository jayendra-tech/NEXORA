/* ==========================================
   NEXORA — Explore Beyond Tomorrow
   Main Application Script
========================================== */

const $ = (id) => document.getElementById(id);

const STORAGE = {
  country: "nexora_country",
  language: "nexora_language",
  theme: "nexora_theme",
  sound: "nexora_sound",
  nickname: "nexora_nickname",
  session: "nexora_session",
  ideas: "nexora_ideas"
};

let currentGame = null;
let gameTimer = null;
let gameScore = 0;
let memorySequence = [];
let memoryInput = [];
let memoryLevel = 0;

/* ---------- PAGE NAVIGATION ---------- */

function showPage(pageId) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.add("hidden");
  });

  const selectedPage = $(pageId);

  if (selectedPage) {
    selectedPage.classList.remove("hidden");
  } else {
    console.warn("Page not found:", pageId);
    return;
  }

  const simplePages = ["welcome", "setup", "login"];
  const isSimple = simplePages.includes(pageId);

  if ($("header")) {
    $("header").classList.toggle("hidden", isSimple);
  }

  document.querySelectorAll(".bottom-nav").forEach(nav => {
    nav.classList.toggle("hidden", isSimple);
  });

  if ($("footer")) {
    $("footer").classList.toggle("hidden", isSimple);
  }

  window.scrollTo({ top: 0, behavior: "smooth" });

  if (pageId === "home") updateGreeting();
}

/* ---------- SETUP ---------- */

function saveSetup() {
  const country = $("country")?.value;
  const language = $("language")?.value || "English";

  if (!country) {
    alert("Please select your country first.");
    return;
  }

  localStorage.setItem(STORAGE.country, country);
  localStorage.setItem(STORAGE.language, language);

  if ($("settings-language")) {
    $("settings-language").value = language;
  }

  showPage("login");
}

function showAuthNotice() {
  alert(
    "Google Login and Mobile OTP are not connected yet.\n\n" +
    "For now, you can continue using Guest Access."
  );
}

/* ---------- GUEST ACCESS ---------- */

function enterGuest() {
  localStorage.setItem(STORAGE.session, "guest");

  showPage("home");
  updateGreeting();
  renderIdeas();

  if (localStorage.getItem(STORAGE.sound) !== "off") {
    setTimeout(playWelcome, 500);
  }
}

function logout() {
  localStorage.removeItem(STORAGE.session);

  if (localStorage.getItem(STORAGE.country)) {
    showPage("login");
  } else {
    showPage("welcome");
  }
}

/* ---------- GREETING ---------- */

function updateGreeting() {
  const nickname = localStorage.getItem(STORAGE.nickname) || "Explorer";

  if ($("home-greeting")) {
    $("home-greeting").textContent = "Welcome, " + nickname + "!";
  }
}

/* ---------- PROFILE ---------- */

function saveNickname() {
  const input = $("nickname");

  if (!input) return;

  const nickname = input.value.trim();

  if (!nickname) {
    alert("Please enter a nickname.");
    return;
  }

  localStorage.setItem(STORAGE.nickname, nickname);

  if ($("profile-message")) {
    $("profile-message").textContent = "Profile updated successfully!";
  }

  updateGreeting();
}

/* ---------- THEME SETTINGS ---------- */

function changeTheme() {
  const selector = $("theme");

  if (!selector) return;

  const theme = selector.value;

  localStorage.setItem(STORAGE.theme, theme);
  applyTheme(theme);
}

function applyTheme(theme) {
  const prefersDark = window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;

  const isDark = theme === "dark" ||
    (theme === "system" && prefersDark);

  document.body.classList.toggle("light-theme", !isDark);
}

function changeLanguage() {
  const selector = $("settings-language");

  if (!selector) return;

  localStorage.setItem(STORAGE.language, selector.value);

  alert(
    "Language preference saved. " +
    "Full translation support will be added in a future update."
  );
}

/* ---------- SOUND ---------- */

function toggleSound() {
  const button = $("sound-toggle");

  const currentlyOn =
    localStorage.getItem(STORAGE.sound) !== "off";

  const newValue = currentlyOn ? "off" : "on";

  localStorage.setItem(STORAGE.sound, newValue);

  if (button) {
    button.textContent = newValue === "on" ? "On" : "Off";
  }
}

function playWelcome() {
  if (localStorage.getItem(STORAGE.sound) === "off") return;

  if (!("speechSynthesis" in window)) {
    console.log("Speech synthesis is not supported.");
    return;
  }

  window.speechSynthesis.cancel();

  const language =
    localStorage.getItem(STORAGE.language) || "English";

  const message = language === "Hindi"
    ? "नेक्सोरा में आपका स्वागत है। भविष्य की खोज करें।"
    : "Welcome to NEXORA. Explore Beyond Tomorrow.";

  const speech = new SpeechSynthesisUtterance(message);

  speech.lang = language === "Hindi" ? "hi-IN" : "en-US";
  speech.rate = 0.9;
  speech.pitch = 1;

  window.speechSynthesis.speak(speech);
}

/* ---------- IDEAS BOARD ---------- */

function getIdeas() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE.ideas)) || [];
  } catch {
    return [];
  }
}

function addIdea() {
  const type = $("idea-type");
  const input = $("idea-text");

  if (!input || !input.value.trim()) {
    alert("Please write your idea first.");
    return;
  }

  const ideas = getIdeas();

  ideas.unshift({
    id: Date.now(),
    type: type ? type.value : "General",
    text: input.value.trim(),
    date: new Date().toLocaleDateString()
  });

  localStorage.setItem(STORAGE.ideas, JSON.stringify(ideas));

  input.value = "";
  renderIdeas();
}

function renderIdeas() {
  const list = $("idea-list");

  if (!list) return;

  list.replaceChildren();

  const ideas = getIdeas();

  if (ideas.length === 0) {
    const empty = document.createElement("p");
    empty.textContent = "No ideas yet. Share your first idea!";
    list.appendChild(empty);
    return;
  }

  ideas.forEach(idea => {
    const card = document.createElement("div");
    card.className = "panel";

    const heading = document.createElement("h3");
    heading.textContent = idea.type;

    const content = document.createElement("p");
    content.textContent = idea.text;

    const date = document.createElement("small");
    date.textContent = idea.date;

    const remove = document.createElement("button");
    remove.textContent = "Delete";
    remove.addEventListener("click", () => deleteIdea(idea.id));

    card.append(heading, content, date, remove);
    list.appendChild(card);
  });
}

function deleteIdea(id) {
  const updated = getIdeas().filter(idea => idea.id !== id);

  localStorage.setItem(STORAGE.ideas, JSON.stringify(updated));
  renderIdeas();
}

/* ---------- GAME SYSTEM ---------- */

function clearGameTimer() {
  if (gameTimer) {
    clearInterval(gameTimer);
    gameTimer = null;
  }
}

function startGame(gameName) {
  clearGameTimer();

  currentGame = gameName;
  gameScore = 0;
  memoryLevel = 0;
  memorySequence = [];
  memoryInput = [];

  if ($("game-title")) {
    $("game-title").textContent = gameName;
  }

  if ($("game-feedback")) {
    $("game-feedback").textContent = "";
  }

  if ($("game-choices")) {
    $("game-choices").replaceChildren();
  }

  if ($("game-area")) {
    $("game-area").classList.remove("hidden");
  }

  if ($("game-question")) {
    $("game-question").textContent = "";
  }

  switch (gameName) {
    case "Memory Game":
      startMemoryGame();
      break;

    case "Logic Puzzles":
      startLogicGame();
      break;

    case "Number Challenge":
      startNumberGame();
      break;

    case "Quiz Challenge":
      startQuizGame();
      break;

    case "Word Puzzle":
      startWordGame();
      break;

    default:
      showFeedback("Game coming soon!");
  }
}

function closeGame() {
  clearGameTimer();

  if ($("game-area")) {
    $("game-area").classList.add("hidden");
  }

  currentGame = null;
}

/* ---------- GAME HELPERS ---------- */

function showQuestion(question) {
  if ($("game-question")) {
    $("game-question").textContent = question;
  }
}

function showFeedback(message) {
  if ($("game-feedback")) {
    $("game-feedback").textContent = message;
  }
}

function addChoice(label, callback) {
  const container = $("game-choices");

  if (!container) return;

  const button = document.createElement("button");
  button.textContent = label;
  button.addEventListener("click", callback);

  container.appendChild(button);
}

/* ---------- MEMORY GAME ---------- */

function startMemoryGame() {
  memorySequence = [];
  memoryLevel = 0;

  nextMemoryLevel();
}

function nextMemoryLevel() {
  memoryLevel++;
  memoryInput = [];

  const number = Math.floor(Math.random() * 9) + 1;
  memorySequence.push(number);

  showQuestion(
    "Level " + memoryLevel +
    ": Remember this sequence: " +
    memorySequence.join(" - ")
  );

  showFeedback("Remember the sequence, then enter it.");

  const container = $("game-choices");

  if (!container) return;

  container.replaceChildren();

  const startButton = document.createElement("button");
  startButton.textContent = "I Remember!";
  startButton.addEventListener("click", showMemoryOptions);

  container.appendChild(startButton);
}

function showMemoryOptions() {
  const container = $("game-choices");

  if (!container) return;

  container.replaceChildren();

  showQuestion("Repeat the sequence in the correct order.");

  for (let i = 1; i <= 9; i++) {
    addChoice(String(i), () => {
      memoryInput.push(i);

      const position = memoryInput.length - 1;

      if (memoryInput[position] !== memorySequence[position]) {
        showFeedback("Not quite! Try again.");
        memoryLevel = 0;
        memorySequence = [];
        setTimeout(startMemoryGame, 1000);
        return;
      }

      if (memoryInput.length === memorySequence.length) {
        showFeedback("Correct! Moving to next level.");
        setTimeout(nextMemoryLevel, 900);
      }
    });
  }
}

/* ---------- LOGIC PUZZLES ---------- */

const logicQuestions = [
  {
    question: "What comes next? 2, 4, 6, 8, ?",
    answer: "10",
    choices: ["9", "10", "12"]
  },
  {
    question: "What comes next? 5, 10, 15, 20, ?",
    answer: "25",
    choices: ["22", "25", "30"]
  },
  {
    question: "Which one is different?",
    answer: "Apple",
    choices: ["Carrot", "Potato", "Apple"]
  }
];

let logicIndex = 0;

function startLogicGame() {
  logicIndex = 0;
  showLogicQuestion();
}

function showLogicQuestion() {
  if (logicIndex >= logicQuestions.length) {
    showQuestion("Puzzle completed!");
    showFeedback("Great logical thinking!");
    return;
  }

  const q = logicQuestions[logicIndex];

  showQuestion(q.question);

  const container = $("game-choices");
  if (!container) return;

  container.replaceChildren();

  q.choices.forEach(choice => {
    addChoice(choice, () => {
      if (choice === q.answer) {
        logicIndex++;
        showFeedback("Correct!");
        setTimeout(showLogicQuestion, 700);
      } else {
        showFeedback("Try again!");
      }
    });
  });
}

/* ---------- NUMBER CHALLENGE ---------- */

let numberAnswer = 0;

function startNumberGame() {
  const a = Math.floor(Math.random() * 20) + 1;
  const b = Math.floor(Math.random() * 20) + 1;

  numberAnswer = a + b;

  showQuestion("Solve: " + a + " + " + b);

  const container = $("game-choices");
  if (!container) return;

  container.replaceChildren();

  [numberAnswer, numberAnswer + 2, numberAnswer - 2]
    .sort(() => Math.random() - 0.5)
    .forEach(answer => {
      addChoice(String(answer), () => {
        if (answer === numberAnswer) {
          showFeedback("Excellent! Correct answer.");
          setTimeout(startNumberGame, 1200);
        } else {
          showFeedback("Not correct. Try again!");
        }
      });
    });
}

/* ---------- QUIZ CHALLENGE ---------- */

const quizQuestions = [
  {
    q: "Which planet is known as the Red Planet?",
    a: "Mars",
    c: ["Earth", "Mars", "Venus"]
  },
  {
    q: "What does AI stand for?",
    a: "Artificial Intelligence",
    c: ["Automatic Internet", "Artificial Intelligence", "Advanced Information"]
  },
  {
    q: "Which is the largest planet?",
    a: "Jupiter",
    c: ["Mars", "Earth", "Jupiter"]
  },
  {
    q: "Which gas do plants absorb?",
    a: "Carbon Dioxide",
    c: ["Oxygen", "Carbon Dioxide", "Nitrogen"]
  }
];

let quizIndex = 0;

function startQuizGame() {
  quizIndex = 0;
  showQuizQuestion();
}

function showQuizQuestion() {
  if (quizIndex >= quizQuestions.length) {
    showQuestion("Quiz completed!");
    showFeedback("Congratulations! You completed the quiz.");
    return;
  }

  const q = quizQuestions[quizIndex];

  showQuestion(q.q);

  const container = $("game-choices");
  if (!container) return;

  container.replaceChildren();

  q.c.forEach(choice => {
    addChoice(choice, () => {
      if (choice === q.a) {
        quizIndex++;
        showFeedback("Correct answer!");
        setTimeout(showQuizQuestion, 700);
      } else {
        showFeedback("Incorrect. Try again!");
      }
    });
  });
}

/* ---------- WORD PUZZLE ---------- */

const wordQuestions = [
  { word: "LEPPA", answer: "APPLE" },
  { word: "RATSE", answer: "STARE" },
  { word: "NOLPTEA", answer: "PLANETO" }
];

let wordIndex = 0;

function startWordGame() {
  wordIndex = 0;
  showWordQuestion();
}

function showWordQuestion() {
  if (wordIndex >= wordQuestions.length) {
    showQuestion("Word Puzzle completed!");
    showFeedback("Well done!");
    return;
  }

  const q = wordQuestions[wordIndex];

  showQuestion("Unscramble this word: " + q.word);

  const container = $("game-choices");
  if (!container) return;

  container.replaceChildren();

  const input = document.createElement("input");
  input.type = "text";
  input.placeholder = "Your answer";

  const button = document.createElement("button");
  button.textContent = "Check Answer";

  button.addEventListener("click", () => {
    if (input.value.trim().toUpperCase() === q.answer) {
      wordIndex++;
      showFeedback("Correct!");
      setTimeout(showWordQuestion, 700);
    } else {
      showFeedback("Try again!");
    }
  });

  container.append(input, button);
}

/* ---------- INITIALIZATION ---------- */

function initializeNexora() {
  const savedTheme =
    localStorage.getItem(STORAGE.theme) || "dark";

  const savedLanguage =
    localStorage.getItem(STORAGE.language) || "English";

  const savedSound =
    localStorage.getItem(STORAGE.sound) || "on";

  applyTheme(savedTheme);

  if ($("theme")) {
    $("theme").value = savedTheme;
  }

  if ($("settings-language")) {
    $("settings-language").value = savedLanguage;
  }

  if ($("sound-toggle")) {
    $("sound-toggle").textContent =
      savedSound === "on" ? "On" : "Off";
  }

  if ($("nickname")) {
    $("nickname").value =
      localStorage.getItem(STORAGE.nickname) || "";
  }

  renderIdeas();

  const splash = $("splash");

  setTimeout(() => {
    if (splash) {
      splash.classList.add("hidden");
    }

    if (localStorage.getItem(STORAGE.session) === "guest") {
      showPage("home");
    } else if (localStorage.getItem(STORAGE.country)) {
      showPage("login");
    } else {
      showPage("welcome");
    }
  }, 2200);

  if ("serviceWorker" in navigator && location.protocol === "https:") {
    navigator.serviceWorker.register("./service-worker.js")
      .catch(error => {
        console.log("Service Worker registration failed:", error);
      });
  }
}

document.addEventListener("DOMContentLoaded", initializeNexora);
