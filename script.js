(function () {
  "use strict";

  const reducedMotion = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
    : false;

  function applyDuskyBrandAndStyles() {
    if (!document.querySelector('link[data-dusky-brand="true"]')) {
      const sheet = document.createElement("link");
      sheet.rel = "stylesheet";
      sheet.href = document.documentElement.lang === "en" && document.querySelector("body")
        ? "../dusky.css"
        : "dusky.css";
      sheet.dataset.duskyBrand = "true";
      document.head.appendChild(sheet);

      if (window.location.pathname.includes("/en/")) {
        sheet.href = "../dusky.css";
      }
    }

    const replaceBrand = (value) => value
      .replace(/\bCATTE\b/g, "DUSKY")
      .replace(/\bCatte\b/g, "Dusky");

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent || !/\b(?:Catte|CATTE)\b/.test(node.nodeValue || "")) return NodeFilter.FILTER_REJECT;
        if (parent.closest("script, style, textarea, input, select, option, code, pre")) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });

    const nodes = [];
    let node;
    while ((node = walker.nextNode())) nodes.push(node);
    nodes.forEach((textNode) => { textNode.nodeValue = replaceBrand(textNode.nodeValue); });

    document.querySelectorAll("[title], [alt], [aria-label]").forEach((element) => {
      ["title", "alt", "aria-label"].forEach((attribute) => {
        if (element.hasAttribute(attribute)) {
          element.setAttribute(attribute, replaceBrand(element.getAttribute(attribute)));
        }
      });
    });

    document.querySelectorAll("meta[name='description'], meta[property='og:title'], meta[property='og:description']").forEach((meta) => {
      if (meta.hasAttribute("content")) meta.setAttribute("content", replaceBrand(meta.getAttribute("content")));
    });

    if (document.title) document.title = replaceBrand(document.title);
  }

  function applyForsakenTextEffect() {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent || !/\bforsaken\b/i.test(node.nodeValue || "")) return NodeFilter.FILTER_REJECT;
        if (parent.closest("script, style, noscript, textarea, input, select, option, code, pre, .forsaken-glitch, [data-no-forsaken-glitch]")) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });

    const textNodes = [];
    let current;
    while ((current = walker.nextNode())) textNodes.push(current);

    const mentionPattern = /\bforsaken\b/gi;
    textNodes.forEach((textNode) => {
      const source = textNode.nodeValue;
      const fragment = document.createDocumentFragment();
      let lastIndex = 0;
      let match;
      mentionPattern.lastIndex = 0;
      while ((match = mentionPattern.exec(source)) !== null) {
        if (match.index > lastIndex) fragment.appendChild(document.createTextNode(source.slice(lastIndex, match.index)));
        const mention = document.createElement("span");
        mention.className = "forsaken-glitch";
        mention.dataset.text = match[0];
        mention.textContent = match[0];
        fragment.appendChild(mention);
        lastIndex = match.index + match[0].length;
      }
      if (lastIndex < source.length) fragment.appendChild(document.createTextNode(source.slice(lastIndex)));
      textNode.parentNode.replaceChild(fragment, textNode);
    });
  }

  function initializeSlideshow() {
    const slides = Array.from(document.querySelectorAll(".hero-slide"));
    if (!slides.length) return;
    const locationLabel = document.querySelector("[data-slide-location]");
    const slideCount = document.querySelector("[data-slide-count]");
    const stepButtons = Array.from(document.querySelectorAll("[data-slide-step]"));
    let active = slides.findIndex((slide) => slide.classList.contains("is-active"));
    if (active < 0) active = 0;
    slides.forEach((slide, index) => slide.classList.toggle("is-active", index === active));

    function updateLabels() {
      if (locationLabel) locationLabel.textContent = (slides[active].dataset.location || "LOCATION").toUpperCase();
      if (slideCount) slideCount.textContent = String(active + 1).padStart(2, "0") + " / " + String(slides.length).padStart(2, "0");
    }

    function showSlide(nextIndex) {
      slides[active].classList.remove("is-active");
      active = (nextIndex + slides.length) % slides.length;
      slides[active].classList.add("is-active");
      updateLabels();
    }

    updateLabels();
    if (slides.length < 2) { stepButtons.forEach((button) => { button.disabled = true; }); return; }

    let timer = null;
    const interval = 6500;
    function stopAutoplay() { if (timer !== null) { window.clearInterval(timer); timer = null; } }
    function startAutoplay() { stopAutoplay(); if (reducedMotion || document.visibilityState !== "visible") return; timer = window.setInterval(() => showSlide(active + 1), interval); }

    stepButtons.forEach((button) => button.addEventListener("click", () => {
      const direction = Number(button.dataset.slideStep || 1);
      showSlide(active + (Number.isFinite(direction) ? direction : 1));
      startAutoplay();
    }));

    const hero = document.querySelector(".hero");
    if (hero) {
      hero.addEventListener("focusin", stopAutoplay);
      hero.addEventListener("focusout", (event) => { if (!hero.contains(event.relatedTarget)) startAutoplay(); });
    }
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") startAutoplay(); else stopAutoplay(); });
    startAutoplay();
  }

  function initializeRevealEffects() {
    const revealItems = Array.from(document.querySelectorAll(".reveal"));
    if (!revealItems.length) return;
    if (!("IntersectionObserver" in window) || reducedMotion) { revealItems.forEach((item) => item.classList.add("is-visible")); return; }
    const observer = new IntersectionObserver((entries, activeObserver) => {
      entries.forEach((entry) => { if (!entry.isIntersecting) return; entry.target.classList.add("is-visible"); activeObserver.unobserve(entry.target); });
    }, { threshold: 0.08, rootMargin: "0px 0px -24px 0px" });
    revealItems.forEach((item) => observer.observe(item));
  }

  function initializeContentsNavigation() {
    const sections = Array.from(document.querySelectorAll(".content-section[id]"));
    const links = Array.from(document.querySelectorAll('.contents a[href^="#"]'));
    if (!sections.length || !links.length || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (!entry.isIntersecting) return; links.forEach((link) => link.classList.toggle("is-active", link.getAttribute("href") === "#" + entry.target.id)); });
    }, { rootMargin: "-25% 0px -60% 0px" });
    sections.forEach((section) => observer.observe(section));
  }

  async function loadRobloxAvatar() {
    const avatar = document.getElementById("roblox-avatar");
    const fallback = document.getElementById("roblox-avatar-fallback");
    if (!avatar || !fallback) return;
    const userId = "3963165572";
    const worker = "https://mute-block-ffb9.maykonvinicius351.workers.dev";
    try {
      const response = await fetch(`${worker}/roblox/${userId}`);
      if (!response.ok) throw new Error("Avatar lookup failed.");
      const result = await response.json();
      if (result.state !== "Completed" || typeof result.imageUrl !== "string") throw new Error("Roblox avatar is unavailable.");
      const imageURL = new URL(result.imageUrl);
      if (imageURL.protocol !== "https:" || !(imageURL.hostname === "rbxcdn.com" || imageURL.hostname.endsWith(".rbxcdn.com"))) throw new Error("Invalid Roblox avatar image URL.");
      const preload = new Image();
      preload.onload = () => { avatar.src = imageURL.href; avatar.hidden = false; fallback.hidden = true; };
      preload.onerror = () => { avatar.hidden = true; fallback.hidden = false; };
      preload.src = imageURL.href;
    } catch (error) { console.warn("Roblox avatar unavailable:", error); avatar.hidden = true; fallback.hidden = false; }
  }

  function initializeScrollProgress() {
    const progress = document.createElement("div");
    progress.className = "scroll-progress";
    progress.setAttribute("aria-hidden", "true");
    document.body.appendChild(progress);
    let frame = null;
    function update() { frame = null; const scrollable = document.documentElement.scrollHeight - window.innerHeight; const amount = scrollable > 0 ? window.scrollY / scrollable : 0; progress.style.transform = `scaleX(${Math.min(1, Math.max(0, amount))})`; }
    function requestUpdate() { if (frame !== null) return; frame = window.requestAnimationFrame(update); }
    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate, { passive: true });
    update();
  }

  function initializePointerEffects() {
    const hasFinePointer = window.matchMedia && window.matchMedia("(pointer: fine)").matches;
    if (!hasFinePointer || reducedMotion) return;
    const interactivePanels = Array.from(document.querySelectorAll(".link-card, .content-section, .interest-item, .discord-rule"));
    interactivePanels.forEach((panel) => {
      panel.addEventListener("pointermove", (event) => {
        const bounds = panel.getBoundingClientRect();
        if (!bounds.width || !bounds.height) return;
        const x = Math.min(1, Math.max(0, (event.clientX - bounds.left) / bounds.width));
        const y = Math.min(1, Math.max(0, (event.clientY - bounds.top) / bounds.height));
        panel.style.setProperty("--pointer-x", `${(x * 100).toFixed(1)}%`);
        panel.style.setProperty("--pointer-y", `${(y * 100).toFixed(1)}%`);
        if (panel.classList.contains("link-card")) { panel.style.setProperty("--tilt-x", `${((x - 0.5) * 3.2).toFixed(2)}deg`); panel.style.setProperty("--tilt-y", `${((0.5 - y) * 2.4).toFixed(2)}deg`); }
      }, { passive: true });
      panel.addEventListener("pointerleave", () => { panel.style.setProperty("--pointer-x", "50%"); panel.style.setProperty("--pointer-y", "50%"); panel.style.setProperty("--tilt-x", "0deg"); panel.style.setProperty("--tilt-y", "0deg"); }, { passive: true });
    });
  }

  function initializeHeroPointerDepth() {
    const hero = document.querySelector(".home-hero, .hero");
    if (!hero || !window.matchMedia || !window.matchMedia("(pointer: fine)").matches || reducedMotion) return;
    hero.addEventListener("pointermove", (event) => {
      const bounds = hero.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width - 0.5;
      const y = (event.clientY - bounds.height) / bounds.height - 0.5;
      hero.style.setProperty("--hero-shift-x", `${(x * 5).toFixed(1)}px`);
      hero.style.setProperty("--hero-shift-y", `${(y * 5).toFixed(1)}px`);
    }, { passive: true });
    hero.addEventListener("pointerleave", () => { hero.style.setProperty("--hero-shift-x", "0px"); hero.style.setProperty("--hero-shift-y", "0px"); }, { passive: true });
  }

  function initialize() {
    applyDuskyBrandAndStyles();
    applyForsakenTextEffect();
    initializeSlideshow();
    initializeRevealEffects();
    initializeContentsNavigation();
    loadRobloxAvatar();
    initializeScrollProgress();
    initializePointerEffects();
    initializeHeroPointerDepth();
    document.documentElement.classList.add("js-ready");
  }

  initialize();
})();
