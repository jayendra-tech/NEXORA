/* =====================================
   NEXORA 2.1
   Explore Beyond Tomorrow
===================================== */

const $ = id => document.getElementById(id);

const KEY = {
  country: "nexora_country",
  language: "nexora_language",
  theme: "nexora_theme",
  sound: "nexora_sound",
  nickname: "nexora_nickname",
  session: "nexora_session",
  ideas: "nexora_ideas",
  xp: "nexora_xp"
};

let memorySequence = [];
let memoryInput = [];
let memoryLevel = 0;
let logicIndex = 0;
let quizIndex = 0;
let wordIndex = 0;
let numberIndex = 0;
let numberTarget = 0;

const XP_REWARDS = {
  daily: 10,
  game: 15,
  lesson: 20
};

const LEVEL_STEP = 100;

/* ---------- NAVIGATION ---------- */

function showPage(id) {
  const app = $("app");

  if (app) app.classList.remove("hidden");

  document.querySelectorAll(".page").forEach(page => {
    page.classList.add("hidden");
  });

  const page = $(id);

  if (!page) {
    console.error("Page not found:", id);
    return;
  }

  page.classList.remove("hidden");

  document.querySelectorAll(".bottom-nav [data-page]").forEach(button => {
    const active = button.dataset.page === id;

    button.classList.toggle("active", active);

    if (active) {
      button.setAttribute("aria-current", "page");
    } else {
      button.removeAttribute("aria-current");
    }
  });

  const simple = ["welcome", "setup", "login"].includes(id);

  $("header")?.classList.toggle("hidden", simple);
  $("footer")?.classList.toggle("hidden", simple);

  document.querySelectorAll(".bottom-nav").forEach(nav => {
    nav.classList.toggle("hidden", simple);
  });

  if (id === "home") updateGreeting();

  if (["home", "profile", "learning"].includes(id)) {
    renderXP();
  }

  window.scrollTo(0, 0);
}

/* ---------- SETUP ---------- */

function saveSetup() {
  const country = $("country")?.value.trim();
  const language = $("language")?.value || "en";

  if (!country) {
    alert("Please select your country.");
    return;
  }

  localStorage.setItem(KEY.country, country);
  localStorage.setItem(KEY.language, language);

  if ($("settings-language")) {
    $("settings-language").value = language;
  }

  showPage("login");
}

function showAuthNotice() {
  alert(
    "Google Login and Mobile OTP are not connected yet. " +
    "Please use Guest Access for this preview."
  );
}

/* ---------- GUEST ---------- */

function enterGuest() {
  localStorage.setItem(KEY.session, "guest");

  showPage("home");
  renderIdeas();
  updateGreeting();
  awardDailyXP();
  renderXP();
}

function logout() {
  localStorage.removeItem(KEY.session);

  showPage(
    localStorage.getItem(KEY.country) ? "login" : "welcome"
  );
}

/* ---------- GREETING ---------- */

function updateGreeting() {
  const name = localStorage.getItem(KEY.nickname) || "Explorer";

  if ($("home-greeting")) {
    $("home-greeting").textContent = "Welcome, " + name + "!";
  }
}

/* ---------- PROFILE ---------- */

function saveNickname() {
  const input = $("nickname");
  const name = input?.value.trim();

  if (!name) {
    alert("Enter a nickname first.");
    return;
  }

  localStorage.setItem(KEY.nickname, name);

  if ($("profile-message")) {
    $("profile-message").textContent = "Profile saved successfully!";
  }

  updateGreeting();
}

/* ---------- THEME ---------- */

function changeTheme(value) {
  const requested = value || $("theme")?.value || "dark";

  const theme = ["dark", "light", "system"].includes(requested)
    ? requested
    : "dark";

  localStorage.setItem(KEY.theme, theme);

  const systemDark = window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;

  const dark = theme === "dark" ||
    (theme === "system" && systemDark);

  document.body.classList.toggle("light", !dark);
}

// Update System Default when device appearance changes.
if (window.matchMedia) {
  const appearanceQuery =
    window.matchMedia("(prefers-color-scheme: dark)");

  const refreshSystemTheme = () => {
    if (localStorage.getItem(KEY.theme) === "system") {
      changeTheme("system");
    }
  };

  if (appearanceQuery.addEventListener) {
    appearanceQuery.addEventListener("change", refreshSystemTheme);
  } else if (appearanceQuery.addListener) {
    appearanceQuery.addListener(refreshSystemTheme);
  }
}

/* ---------- LANGUAGE ---------- */

function changeLanguage(value) {
  const language = value ||
    $("settings-language")?.value ||
    "en";

  localStorage.setItem(KEY.language, language);

  alert("Language preference saved. Full translations are coming later.");
}

/* ---------- XP & LEVEL SYSTEM ---------- */

function getXPData() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY.xp));

    return {
      total: Number(saved?.total) || 0,

      completedGames: Array.isArray(saved?.completedGames)
        ? saved.completedGames
        : [],

      completedLessons: Array.isArray(saved?.completedLessons)
        ? saved.completedLessons
        : [],

      history: Array.isArray(saved?.history)
        ? saved.history
        : [],

      lastDaily: saved?.lastDaily || ""
    };

  } catch {
    return {
      total: 0,
      completedGames: [],
      completedLessons: [],
      history: [],
      lastDaily: ""
    };
  }
}

function saveXPData(data) {
  localStorage.setItem(KEY.xp, JSON.stringify(data));
}

function addXP(amount, label) {
  const data = getXPData();

  data.total += amount;

  data.history.unshift({
    label,
    amount,
    date: new Date().toLocaleString()
  });

  data.history = data.history.slice(0, 40);

  saveXPData(data);
  renderXP();
}

function awardDailyXP() {
  const data = getXPData();

  const now = new Date();

  const today =
    now.getFullYear() + "-" +
    String(now.getMonth() + 1).padStart(2, "0") + "-" +
    String(now.getDate()).padStart(2, "0");

  if (data.lastDaily === today) return;

  data.lastDaily = today;
  data.total += XP_REWARDS.daily;

  data.history.unshift({
    label: "Daily login bonus",
    amount: XP_REWARDS.daily,
    date: new Date().toLocaleString()
  });

  data.history = data.history.slice(0, 40);

  saveXPData(data);
  renderXP();
}

function completeGame(gameName) {
  const data = getXPData();

  if (data.completedGames.includes(gameName)) {
    feedback("Game completed! XP for this game was already collected.");
    return;
  }

  data.completedGames.push(gameName);
  data.total += XP_REWARDS.game;

  data.history.unshift({
    label: gameName + " completed",
    amount: XP_REWARDS.game,
    date: new Date().toLocaleString()
  });

  data.history = data.history.slice(0, 40);

  saveXPData(data);
  renderXP();

  feedback("Game completed! +" + XP_REWARDS.game + " XP earned.");
}

function completeLesson(lessonId) {
  const data = getXPData();

  if (data.completedLessons.includes(lessonId)) return;

  data.completedLessons.push(lessonId);
  data.total += XP_REWARDS.lesson;

  data.history.unshift({
    label: lessonId.toUpperCase() + " learning completed",
    amount: XP_REWARDS.lesson,
    date: new Date().toLocaleString()
  });

  data.history = data.history.slice(0, 40);

  saveXPData(data);
  renderXP();
  updateLessonButtons();
}

function renderXP() {
  const data = getXPData();

  const level = Math.floor(data.total / LEVEL_STEP) + 1;
  const currentLevelXP = data.total % LEVEL_STEP;
  const percent = currentLevelXP;

  const values = [
    ["home-xp", "home-level", "home-xp-bar", "home-xp-next"],
    ["profile-xp", "profile-level", "profile-xp-bar", "profile-xp-next"]
  ];

  values.forEach(([totalId, levelId, barId, nextId]) => {
    if ($(totalId)) {
      $(totalId).textContent = data.total;
    }

    if ($(levelId)) {
      $(levelId).textContent = "Level " + level;
    }

    if ($(barId)) {
      $(barId).style.width = percent + "%";
    }

    if ($(nextId)) {
      $(nextId).textContent =
        currentLevelXP + " / " + LEVEL_STEP +
        " XP to Level " + (level + 1);
    }
  });

  const history = $("xp-history");

  if (history) {
    history.replaceChildren();

    if (!data.history.length) {
      const empty = document.createElement("p");

      empty.textContent = "Your XP journey will appear here.";

      history.appendChild(empty);

    } else {
      data.history.slice(0, 12).forEach(item => {
        const row = document.createElement("div");

        row.className = "xp-history-item";

        const label = document.createElement("span");

        label.textContent = item.label + " · " + item.date;

        const amount = document.createElement("strong");

        amount.textContent = "+" + item.amount + " XP";

        row.append(label, amount);

        history.appendChild(row);
      });
    }
  }

  updateLessonButtons();
}

function updateLessonButtons() {
  const completed = getXPData().completedLessons;

  ["coding", "science", "ai", "technology"].forEach(id => {
    const button = $("lesson-" + id);

    if (!button) return;

    const done = completed.includes(id);

    button.disabled = done;

    button.textContent = done
      ? "✓ Completed · XP collected"
      : "Mark as completed · +20 XP";
  });
}

/* ---------- IDEAS BOARD ---------- */

function getIdeas() {
  try {
    return JSON.parse(localStorage.getItem(KEY.ideas)) || [];
  } catch {
    return [];
  }
}

function addIdea() {
  const input = $("idea-text");
  const type = $("idea-type");

  if (!input?.value.trim()) {
    alert("Write your idea first.");
    return;
  }

  const ideas = getIdeas();

  ideas.unshift({
    id: Date.now(),
    type: type?.value || "New Idea",
    text: input.value.trim(),
    date: new Date().toLocaleDateString()
  });

  localStorage.setItem(KEY.ideas, JSON.stringify(ideas));

  input.value = "";

  renderIdeas();
}

function renderIdeas() {
  const list = $("idea-list");

  if (!list) return;

  list.replaceChildren();

  const ideas = getIdeas();

  if (!ideas.length) {
    const p = document.createElement("p");

    p.textContent = "No ideas yet. Share your first idea!";

    list.appendChild(p);

    return;
  }

  ideas.forEach(idea => {
    const card = document.createElement("div");

    card.className = "panel";

    const title = document.createElement("h3");

    title.textContent = idea.type;

    const text = document.createElement("p");

    text.textContent = idea.text;

    const date = document.createElement("small");

    date.textContent = idea.date;

    const button = document.createElement("button");

    button.textContent = "Delete";

    button.addEventListener("click", () => {
      const updated = getIdeas().filter(item => item.id !== idea.id);

      localStorage.setItem(KEY.ideas, JSON.stringify(updated));

      renderIdeas();
    });

    card.append(title, text, date, button);

    list.appendChild(card);
  });
}

/* ---------- GAME HELPERS ---------- */

function startGame(name) {
  const area = $("game-area");

  if (!area) return;

  area.classList.remove("hidden");

  $("game-title").textContent = name;
  $("game-feedback").textContent = "";
  $("game-choices").replaceChildren();

  if (name === "memory") startMemory();
  if (name === "logic") startLogic();
  if (name === "number") startNumber();
  if (name === "quiz") startQuiz();
  if (name === "word") startWord();

  area.scrollIntoView({ behavior: "smooth" });
}

function closeGame() {
  $("game-area")?.classList.add("hidden");
}

function question(text) {
  $("game-question").textContent = text;
}

function feedback(text) {
  $("game-feedback").textContent = text;
}

function choice(text, action) {
  const button = document.createElement("button");

  button.className = "secondary game-option";
  button.textContent = text;

  button.addEventListener("click", action);

  $("game-choices").appendChild(button);
}

/* ---------- MEMORY GAME ---------- */

function startMemory() {
  memorySequence = [];
  memoryLevel = 0;

  nextMemory();
}

function nextMemory() {
  memoryLevel++;
  memoryInput = [];

  memorySequence.push(Math.floor(Math.random() * 9) + 1);

  question(
    "Level " + memoryLevel + ": Remember: " +
    memorySequence.join(" - ")
  );

  feedback("Remember the sequence, then tap I Remember.");

  $("game-choices").replaceChildren();

  choice("I Remember!", showMemoryButtons);
}

function showMemoryButtons() {
  question("Repeat the sequence in the correct order.");

  $("game-choices").replaceChildren();

  for (let n = 1; n <= 9; n++) {
    choice(String(n), () => {
      const position = memoryInput.length;

      if (n !== memorySequence[position]) {
        feedback("Incorrect! Restarting.");

        setTimeout(startMemory, 1000);

        return;
      }

      memoryInput.push(n);

      if (memoryInput.length === memorySequence.length) {
        if (memoryLevel >= 5) {
          completeGame("Memory Game");

          question("Memory Game completed!");

          $("game-choices").replaceChildren();

        } else {
          feedback("Correct! Next level.");

          setTimeout(nextMemory, 900);
        }
      }
    });
  }
}

/* ---------- LOGIC PUZZLES ---------- */

const logicQuestions = [
  ["2, 4, 6, 8, ?", "10", ["9", "10", "12"]],
  ["5, 10, 15, 20, ?", "25", ["22", "25", "30"]],
  ["Which is different?", "Apple", ["Carrot", "Potato", "Apple"]]
];

function startLogic() {
  logicIndex = 0;

  showLogic();
}

function showLogic() {
  if (logicIndex >= logicQuestions.length) {
    question("Puzzle completed!");

    completeGame("Logic Puzzle");

    return;
  }

  const q = logicQuestions[logicIndex];

  question(q[0]);

  $("game-choices").replaceChildren();

  q[2].forEach(answer => {
    choice(answer, () => {
      if (answer === q[1]) {
        logicIndex++;

        feedback("Correct!");

        setTimeout(showLogic, 700);

      } else {
        feedback("Try again!");
      }
    });
  });
}

/* ---------- NUMBER CHALLENGE ---------- */

function startNumber() {
  numberIndex = 0;

  showNumberQuestion();
}

function showNumberQuestion() {
  if (numberIndex >= 5) {
    question("Number Challenge completed!");

    completeGame("Number Challenge");

    return;
  }

  const a = Math.floor(Math.random() * 20) + 1;
  const b = Math.floor(Math.random() * 20) + 1;

  numberTarget = a + b;

  question(
    "Question " + (numberIndex + 1) +
    " of 5: Solve " + a + " + " + b
  );

  $("game-choices").replaceChildren();

  [numberTarget, numberTarget + 2, numberTarget - 2]
    .sort(() => Math.random() - 0.5)
    .forEach(option => {
      choice(String(option), () => {
        if (option === numberTarget) {
          numberIndex++;

          feedback("Correct!");

          setTimeout(showNumberQuestion, 650);

        } else {
          feedback("Try again!");
        }
      });
    });
}

/* ---------- QUIZ ---------- */

const quiz = [
  ["Which planet is the Red Planet?", "Mars", ["Earth", "Mars", "Venus"]],

  ["What does AI stand for?", "Artificial Intelligence",
    ["Automatic Internet", "Artificial Intelligence", "Advanced Information"]],

  ["Largest planet?", "Jupiter", ["Mars", "Earth", "Jupiter"]],

  ["Which gas do plants absorb?", "Carbon Dioxide",
    ["Oxygen", "Carbon Dioxide", "Nitrogen"]]
];

function startQuiz() {
  quizIndex = 0;

  showQuiz();
}

function showQuiz() {
  if (quizIndex >= quiz.length) {
    question("Quiz completed!");

    completeGame("Quiz Challenge");

    return;
  }

  const q = quiz[quizIndex];

  question(q[0]);

  $("game-choices").replaceChildren();

  q[2].forEach(answer => {
    choice(answer, () => {
      if (answer === q[1]) {
        quizIndex++;

        feedback("Correct!");

        setTimeout(showQuiz, 700);

      } else {
        feedback("Incorrect. Try again!");
      }
    });
  });
}

/* ---------- WORD PUZZLE ---------- */

const words = [
  ["LEPPA", "APPLE"],
  ["RATSE", "STARE"],
  ["NOLPTEA", "PLANETO"]
];

function startWord() {
  wordIndex = 0;

  showWord();
}

function showWord() {
  if (wordIndex >= words.length) {
    question("Word Puzzle completed!");

    completeGame("Word Puzzle");

    return;
  }

  question("Unscramble: " + words[wordIndex][0]);

  const area = $("game-choices");

  area.replaceChildren();

  const input = document.createElement("input");

  input.placeholder = "Your answer";

  const button = document.createElement("button");

  button.className = "primary";
  button.textContent = "Check Answer";

  button.addEventListener("click", () => {
    if (input.value.trim().toUpperCase() === words[wordIndex][1]) {
      wordIndex++;

      feedback("Correct!");

      setTimeout(showWord, 700);

    } else {
      feedback("Try again!");
    }
  });

  area.append(input, button);
}

/* ---------- STARTUP ---------- */

function initializeNexora() {
  changeTheme(localStorage.getItem(KEY.theme) || "dark");

  if ($("theme")) {
    $("theme").value = localStorage.getItem(KEY.theme) || "dark";
  }

  if ($("settings-language")) {
    $("settings-language").value =
      localStorage.getItem(KEY.language) || "en";
  }

  if ($("nickname")) {
    $("nickname").value =
      localStorage.getItem(KEY.nickname) || "";
  }

  renderIdeas();
  renderXP();

  // Keep application hidden until intro finishes.
  const finishWelcome = () => {
    $("splash")?.classList.add("fade-away");

    setTimeout(() => {
      $("splash")?.classList.add("hidden");

      if (localStorage.getItem(KEY.session) === "guest") {
        showPage("home");
        awardDailyXP();

      } else if (localStorage.getItem(KEY.country)) {
        showPage("login");

      } else {
        showPage("welcome");
      }

      renderXP();

    }, 750);
  };

  // Phase 1: Logo splash. Phase 2: Written welcome.
  setTimeout(() => {
    const splash = $("splash");

    const welcome = document.querySelector(".splash-welcome");

    if (splash && welcome) {
      splash.classList.add("show-welcome");
      welcome.classList.remove("hidden");
    }

    setTimeout(finishWelcome, 1750);

  }, 2300);

  // Offline support registration.
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    navigator.serviceWorker.register("./service-worker.js")
      .catch(error => console.log("Offline support:", error));
  }
}

document.addEventListener("DOMContentLoaded", initializeNexora);
