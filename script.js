const themeDetails = {
  sunshine: {
    title: "Cosmic Sunshine",
    copy:
      "A bright, optimistic interface inspired by solar energy, warm nebula clouds, and high-clarity presentation."
  },
  moon: {
    title: "Cosmic Moon",
    copy:
      "A calm, night-sky palette tuned for depth, focus, and understated contrast across long-form sections."
  },
  space: {
    title: "Cosmic Space",
    copy:
      "The AI-purple palette centers a futuristic visual language for automation, intelligence, and systems thinking."
  }
};

const body = document.body;
const pageShell = document.querySelector(".page-shell");
const headerShell = document.querySelector(".header-shell");
const themeButtons = Array.from(document.querySelectorAll("[data-theme-choice]"));
const themeTitle = document.getElementById("theme-title");
const themeCopy = document.getElementById("theme-copy");
const starfield = document.querySelector(".starfield");
const revealItems = Array.from(document.querySelectorAll(".reveal"));
const planets = Array.from(document.querySelectorAll(".planet"));
const cursorGlow = document.querySelector(".cursor-glow");
const progressBar = document.querySelector(".scroll-progress-bar");
const backdrop = document.querySelector(".cosmos-backdrop");
const navLinks = Array.from(document.querySelectorAll(".nav-link"));
const anchorLinks = Array.from(document.querySelectorAll('a[href^="#"]'));
const yearNode = document.getElementById("year");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const sections = navLinks
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);

let smoothEnabled = false;
let maxScroll = 1;
let targetScroll = window.scrollY;
let renderedScroll = window.scrollY;
let rafId = 0;
let pointerTargetX = window.innerWidth * 0.7;
let pointerTargetY = window.innerHeight * 0.18;
let pointerCurrentX = pointerTargetX;
let pointerCurrentY = pointerTargetY;

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function shouldUseSmoothScroll() {
  return !reduceMotion.matches && window.innerWidth > 960;
}

function applyTheme(theme) {
  if (!themeDetails[theme]) {
    return;
  }

  body.dataset.theme = theme;
  themeTitle.textContent = themeDetails[theme].title;
  themeCopy.textContent = themeDetails[theme].copy;

  themeButtons.forEach((button) => {
    const isActive = button.dataset.themeChoice === theme;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });

  try {
    localStorage.setItem("kp-theme", theme);
  } catch {
    // Ignore storage failures in restrictive browser modes.
  }

  syncPageHeight();
}

function loadTheme() {
  let storedTheme = "";

  try {
    storedTheme = localStorage.getItem("kp-theme") || "";
  } catch {
    storedTheme = "";
  }

  applyTheme(storedTheme || body.dataset.theme || "space");
}

function buildStarfield() {
  if (!starfield) {
    return;
  }

  const count = window.innerWidth < 720 ? 80 : 150;
  const fragment = document.createDocumentFragment();

  for (let index = 0; index < count; index += 1) {
    const star = document.createElement("span");
    const size = (Math.random() * 2.8 + 0.7).toFixed(2);

    star.style.left = `${Math.random() * 100}%`;
    star.style.top = `${Math.random() * 100}%`;
    star.style.width = `${size}px`;
    star.style.height = `${size}px`;
    star.style.opacity = (Math.random() * 0.72 + 0.2).toFixed(2);
    star.style.setProperty("--twinkle-duration", `${(Math.random() * 7 + 4).toFixed(2)}s`);
    star.style.setProperty("--twinkle-delay", `${(Math.random() * 7).toFixed(2)}s`);
    fragment.appendChild(star);
  }

  starfield.replaceChildren(fragment);
}

function updateRevealVisibility() {
  const triggerPoint = window.innerHeight * 0.9;

  revealItems.forEach((item) => {
    if (item.classList.contains("is-visible")) {
      return;
    }

    const rect = item.getBoundingClientRect();

    if (rect.top < triggerPoint && rect.bottom > -60) {
      item.classList.add("is-visible");
    }
  });
}

function updatePlanetPositions(scrollValue) {
  planets.forEach((planet, index) => {
    const speed = Number(planet.dataset.speed || 0);
    const drift = Number(planet.dataset.drift || 0);
    const rotate = Number(planet.dataset.rotate || 0);
    const xShift = Math.sin(scrollValue * 0.0014 + index * 0.9) * drift;
    const yShift = scrollValue * speed;
    const rotation = scrollValue * rotate;

    planet.style.setProperty("--planet-shift-x", `${xShift.toFixed(2)}px`);
    planet.style.setProperty("--planet-shift-y", `${yShift.toFixed(2)}px`);
    planet.style.setProperty("--planet-rotation", `${rotation.toFixed(2)}deg`);
  });
}

function updateActiveNav(scrollValue) {
  let activeId = sections[0]?.id || "";
  const offset = scrollValue + 180;

  sections.forEach((section) => {
    if (section.offsetTop <= offset) {
      activeId = section.id;
    }
  });

  navLinks.forEach((link) => {
    const isActive = link.getAttribute("href") === `#${activeId}`;
    link.classList.toggle("is-active", isActive);
  });
}

function updateProgress(scrollValue) {
  if (!progressBar) {
    return;
  }

  const progress = clamp(scrollValue / Math.max(maxScroll, 1), 0, 1);
  progressBar.style.transform = `scaleX(${progress.toFixed(4)})`;
}

function updateHeader(scrollValue) {
  if (headerShell) {
    headerShell.classList.toggle("is-scrolled", scrollValue > 36);
  }
}

function updateBackdrop(scrollValue) {
  if (!backdrop || reduceMotion.matches) {
    return;
  }

  const shift = scrollValue * -0.012;
  backdrop.style.transform = `scale(1.08) translate3d(0, ${shift.toFixed(2)}px, 0)`;
}

function updateCursorGlow() {
  if (!cursorGlow || reduceMotion.matches) {
    return;
  }

  pointerCurrentX += (pointerTargetX - pointerCurrentX) * 0.12;
  pointerCurrentY += (pointerTargetY - pointerCurrentY) * 0.12;
  cursorGlow.style.transform = `translate3d(${pointerCurrentX.toFixed(2)}px, ${pointerCurrentY.toFixed(2)}px, 0) translate(-50%, -50%)`;
}

function syncPageHeight() {
  if (!pageShell) {
    return;
  }

  if (smoothEnabled) {
    const pageHeight = Math.ceil(pageShell.scrollHeight);
    body.style.height = `${pageHeight}px`;
    maxScroll = Math.max(pageHeight - window.innerHeight, 1);
  } else {
    body.style.height = "";
    maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
  }
}

function syncSmoothScrollMode() {
  smoothEnabled = shouldUseSmoothScroll();
  body.classList.toggle("has-smooth-scroll", smoothEnabled);

  if (!pageShell) {
    return;
  }

  if (!smoothEnabled) {
    pageShell.style.transform = "";
    body.style.height = "";
    targetScroll = window.scrollY;
    renderedScroll = window.scrollY;
    maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
    return;
  }

  syncPageHeight();
  targetScroll = clamp(window.scrollY, 0, maxScroll);
  renderedScroll = targetScroll;
  pageShell.style.transform = `translate3d(0, ${(-renderedScroll).toFixed(2)}px, 0)`;
}

function updateScene(scrollValue) {
  updateProgress(scrollValue);
  updateHeader(scrollValue);
  updateBackdrop(scrollValue);
  updatePlanetPositions(scrollValue);
  updateActiveNav(scrollValue);
  updateRevealVisibility();
  updateCursorGlow();
}

function renderFrame() {
  if (smoothEnabled && pageShell) {
    targetScroll = clamp(window.scrollY, 0, maxScroll);
    renderedScroll += (targetScroll - renderedScroll) * 0.1;

    if (Math.abs(targetScroll - renderedScroll) < 0.1) {
      renderedScroll = targetScroll;
    }

    pageShell.style.transform = `translate3d(0, ${(-renderedScroll).toFixed(2)}px, 0)`;
  } else {
    renderedScroll = window.scrollY;
  }

  updateScene(renderedScroll);
  rafId = window.requestAnimationFrame(renderFrame);
}

function handleAnchorClicks() {
  anchorLinks.forEach((link) => {
    const targetSelector = link.getAttribute("href");

    if (!targetSelector || targetSelector === "#") {
      return;
    }

    const targetNode = targetSelector === "#top" ? document.getElementById("top") : document.querySelector(targetSelector);

    if (!targetNode) {
      return;
    }

    link.addEventListener("click", (event) => {
      event.preventDefault();

      const targetTop = clamp(targetNode.offsetTop - 110, 0, maxScroll);
      const behavior = smoothEnabled || reduceMotion.matches ? "auto" : "smooth";
      window.scrollTo({ top: targetTop, behavior });
    });
  });
}

function setCurrentYear() {
  if (yearNode) {
    yearNode.textContent = String(new Date().getFullYear());
  }
}

themeButtons.forEach((button) => {
  button.addEventListener("click", () => applyTheme(button.dataset.themeChoice));
});

window.addEventListener(
  "pointermove",
  (event) => {
    pointerTargetX = event.clientX;
    pointerTargetY = event.clientY;
  },
  { passive: true }
);

window.addEventListener(
  "scroll",
  () => {
    targetScroll = window.scrollY;
  },
  { passive: true }
);

window.addEventListener("resize", () => {
  buildStarfield();
  syncSmoothScrollMode();
  syncPageHeight();
});

window.addEventListener("load", () => {
  syncSmoothScrollMode();
  syncPageHeight();
});

if (typeof ResizeObserver !== "undefined" && pageShell) {
  const resizeObserver = new ResizeObserver(() => {
    syncPageHeight();
  });

  resizeObserver.observe(pageShell);
}

if (typeof reduceMotion.addEventListener === "function") {
  reduceMotion.addEventListener("change", () => {
    syncSmoothScrollMode();
    syncPageHeight();
  });
}

loadTheme();
buildStarfield();
handleAnchorClicks();
setCurrentYear();
syncSmoothScrollMode();
syncPageHeight();
updateScene(window.scrollY);

if (!rafId) {
  rafId = window.requestAnimationFrame(renderFrame);
}
