(function () {
  "use strict";

  const reducedMotion = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
    : false;

  function applyForsakenTextEffect() {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent || !/\bforsaken\b/i.test(node.nodeValue || "")) {
          return NodeFilter.FILTER_REJECT;
        }
        if (parent.closest("script, style, noscript, textarea, input, select, option, code, pre, .forsaken-glitch, [data-no-forsaken-glitch]")) {
          return NodeFilter.FILTER_REJECT;
        }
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
        if (match.index > lastIndex) {
          fragment.appendChild(document.createTextNode(source.slice(lastIndex, match.index)));
        }

        const mention = document.createElement("span");
        mention.className = "forsaken-glitch";
        mention.dataset.text = match[0];
        mention.textContent = match[0];
        fragment.appendChild(mention);
        lastIndex = match.index + match[0].length;
      }

      if (lastIndex < source.length) {
        fragment.appendChild(document.createTextNode(source.slice(lastIndex)));
      }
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

    slides.forEach((slide, index) => {
      slide.classList.toggle("is-active", index === active);
    });

    function updateLabels() {
      if (locationLabel) {
        locationLabel.textContent = (slides[active].dataset.location || "LOCATION").toUpperCase();
      }
      if (slideCount) {
        slideCount.textContent = String(active + 1).padStart(2, "0") + " / " + String(slides.length).padStart(2, "0");
      }
    }

    function showSlide(nextIndex) {
      slides[active].classList.remove("is-active");
      active = (nextIndex + slides.length) % slides.length;
      slides[active].classList.add("is-active");
      updateLabels();
    }

    updateLabels();
    if (slides.length < 2) {
      stepButtons.forEach((button) => { button.disabled = true; });
      return;
    }

    let timer = null;
    const interval = 6500;

    function stopAutoplay() {
      if (timer !== null) {
        window.clearInterval(timer);
        timer = null;
      }
    }

    function startAutoplay() {
      stopAutoplay();
      if (reducedMotion || document.visibilityState !== "visible") return;
      timer = window.setInterval(() => showSlide(active + 1), interval);
    }

    stepButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const direction = Number(button.dataset.slideStep || 1);
        showSlide(active + (Number.isFinite(direction) ? direction : 1));
        startAutoplay();
      });
    });

    const hero = document.querySelector(".hero");
    if (hero) {
      // Keep the slideshow moving when the pointer rests over the banner.
      // Pause only while a keyboard user is interacting with its controls.
      hero.addEventListener("focusin", stopAutoplay);
      hero.addEventListener("focusout", (event) => {
        if (!hero.contains(event.relatedTarget)) startAutoplay();
      });
    }
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") startAutoplay();
      else stopAutoplay();
    });
    startAutoplay();
  }

  function initializeRevealEffects() {
    const revealItems = Array.from(document.querySelectorAll(".reveal"));
    if (!revealItems.length) return;

    if (!("IntersectionObserver" in window) || reducedMotion) {
      revealItems.forEach((item) => item.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver((entries, activeObserver) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        activeObserver.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -24px 0px" });

    revealItems.forEach((item) => observer.observe(item));
  }

  function initializeContentsNavigation() {
    const sections = Array.from(document.querySelectorAll(".content-section[id]"));
    const links = Array.from(document.querySelectorAll('.contents a[href^="#"]'));
    if (!sections.length || !links.length || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((link) => {
          link.classList.toggle("is-active", link.getAttribute("href") === "#" + entry.target.id);
        });
      });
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
      if (result.state !== "Completed" || typeof result.imageUrl !== "string") {
        throw new Error("Roblox avatar is unavailable.");
      }

      const imageURL = new URL(result.imageUrl);
      if (imageURL.protocol !== "https:" || !(
        imageURL.hostname === "rbxcdn.com" || imageURL.hostname.endsWith(".rbxcdn.com")
      )) {
        throw new Error("Invalid Roblox avatar image URL.");
      }

      const preload = new Image();
      preload.onload = () => {
        avatar.src = imageURL.href;
        avatar.hidden = false;
        fallback.hidden = true;
      };
      preload.onerror = () => {
        avatar.hidden = true;
        fallback.hidden = false;
      };
      preload.src = imageURL.href;
    } catch (error) {
      console.warn("Roblox avatar unavailable:", error);
      avatar.hidden = true;
      fallback.hidden = false;
    }
  }


  function initializeScrollProgress() {
    const progress = document.createElement("div");
    progress.className = "scroll-progress";
    progress.setAttribute("aria-hidden", "true");
    document.body.appendChild(progress);

    let frame = null;
    function update() {
      frame = null;
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const amount = scrollable > 0 ? window.scrollY / scrollable : 0;
      progress.style.transform = `scaleX(${Math.min(1, Math.max(0, amount))})`;
    }
    function requestUpdate() {
      if (frame !== null) return;
      frame = window.requestAnimationFrame(update);
    }

    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate, { passive: true });
    update();
  }

  function initializePointerEffects() {
    const hasFinePointer = window.matchMedia && window.matchMedia("(pointer: fine)").matches;
    if (!hasFinePointer || reducedMotion) return;

    const interactivePanels = Array.from(document.querySelectorAll(
      ".link-card, .content-section, .interest-item, .discord-rule"
    ));

    interactivePanels.forEach((panel) => {
      panel.addEventListener("pointermove", (event) => {
        const bounds = panel.getBoundingClientRect();
        if (!bounds.width || !bounds.height) return;
        const x = Math.min(1, Math.max(0, (event.clientX - bounds.left) / bounds.width));
        const y = Math.min(1, Math.max(0, (event.clientY - bounds.top) / bounds.height));
        panel.style.setProperty("--pointer-x", `${(x * 100).toFixed(1)}%`);
        panel.style.setProperty("--pointer-y", `${(y * 100).toFixed(1)}%`);

        if (panel.classList.contains("link-card")) {
          panel.style.setProperty("--tilt-x", `${((x - 0.5) * 3.2).toFixed(2)}deg`);
          panel.style.setProperty("--tilt-y", `${((0.5 - y) * 2.4).toFixed(2)}deg`);
        }
      }, { passive: true });

      panel.addEventListener("pointerleave", () => {
        panel.style.setProperty("--pointer-x", "50%");
        panel.style.setProperty("--pointer-y", "50%");
        panel.style.setProperty("--tilt-x", "0deg");
        panel.style.setProperty("--tilt-y", "0deg");
      }, { passive: true });
    });
  }

  function initializeHeroPointerDepth() {
    const hero = document.querySelector(".home-hero, .hero");
    if (!hero || !window.matchMedia || !window.matchMedia("(pointer: fine)").matches || reducedMotion) return;

    hero.addEventListener("pointermove", (event) => {
      const bounds = hero.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width - 0.5;
      const y = (event.clientY - bounds.top) / bounds.height - 0.5;
      hero.style.setProperty("--hero-shift-x", `${(x * 5).toFixed(1)}px`);
      hero.style.setProperty("--hero-shift-y", `${(y * 5).toFixed(1)}px`);
    }, { passive: true });

    hero.addEventListener("pointerleave", () => {
      hero.style.setProperty("--hero-shift-x", "0px");
      hero.style.setProperty("--hero-shift-y", "0px");
    }, { passive: true });
  }


  function initializeSiteSearch() {
    const headerTools = document.querySelector(".header-tools");
    if (!headerTools || !document.querySelector(".primary-nav")) return;

    const isEnglish = (document.documentElement.lang || "").toLowerCase().startsWith("en");
    const copy = isEnglish ? {
      trigger: "Search",
      openLabel: "Search the website",
      kicker: "DUSKY / SITE SEARCH",
      heading: "Find your way around.",
      placeholder: "Search pages, topics, and words...",
      hint: "Search across every page in this language.",
      loading: "Building the search index…",
      noResults: "No pages found. Try another word.",
      resultCount: (count) => count + (count === 1 ? " matching page" : " matching pages"),
      close: "ESC",
      closeLabel: "Close search",
      footer: "↑ ↓ Navigate · Enter Open"
    } : {
      trigger: "Buscar",
      openLabel: "Buscar no site",
      kicker: "DUSKY / BUSCA DO SITE",
      heading: "Encontre seu caminho.",
      placeholder: "Busque páginas, assuntos e palavras...",
      hint: "Pesquise em todas as páginas neste idioma.",
      loading: "Preparando o índice de busca…",
      noResults: "Nenhuma página encontrada. Tente outra palavra.",
      resultCount: (count) => count + (count === 1 ? " página encontrada" : " páginas encontradas"),
      close: "ESC",
      closeLabel: "Fechar busca",
      footer: "↑ ↓ Navegar · Enter Abrir"
    };

    const pages = isEnglish ? [
      { title: "Home", href: "index.html", keywords: "welcome introduction dusky profile" },
      { title: "About", href: "about.html", keywords: "profile biography who am i" },
      { title: "Interests", href: "interests.html", keywords: "games music characters fandoms" },
      { title: "Games", href: "games.html", keywords: "favourite games roblox forsaken gaming" },
      { title: "Notes", href: "notes.html", keywords: "thoughts lists reminders updates journal" },
      { title: "Boundaries", href: "boundaries.html", keywords: "preferences interactions respect privacy" },
      { title: "Socials", href: "socials.html", keywords: "social media links internet profiles" },
      { title: "Honorable mentions", href: "honorable-mentions.html", keywords: "people projects artists appreciation" },
      { title: "Doodle Corner", href: "doodles.html", keywords: "drawings art gallery submissions" },
      { title: "N i k ø's Community", href: "https://wifi68.github.io/niko-community/", keywords: "discord server community portal orientation channels rules" }
    ] : [
      { title: "Início", href: "index.html", keywords: "boas vindas introdução dusky perfil" },
      { title: "Sobre", href: "sobre.html", keywords: "perfil biografia quem sou" },
      { title: "Interesses", href: "interesses.html", keywords: "jogos música personagens fandoms" },
      { title: "Jogos", href: "jogos.html", keywords: "jogos favoritos roblox forsaken videogames" },
      { title: "Notas", href: "notas.html", keywords: "pensamentos listas lembretes atualizações diário" },
      { title: "Limites", href: "limites.html", keywords: "preferências convivência respeito privacidade" },
      { title: "Redes sociais", href: "redes.html", keywords: "redes links perfis internet" },
      { title: "Menções honrosas", href: "mencoes.html", keywords: "pessoas projetos artistas agradecimentos" },
      { title: "Cantinho dos rabiscos", href: "doodles.html", keywords: "desenhos arte galeria envios" },
      { title: "N i k ø's Community", href: "https://wifi68.github.io/niko-community/", keywords: "discord servidor comunidade portal orientação canais regras" }
    ];

    if (headerTools.querySelector(".site-search-trigger")) return;

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "site-search-trigger";
    trigger.setAttribute("aria-label", copy.openLabel);
    trigger.setAttribute("aria-haspopup", "dialog");
    trigger.setAttribute("aria-expanded", "false");
    trigger.innerHTML = '<span class="site-search-trigger-icon" aria-hidden="true">⌕</span><span class="site-search-trigger-label">' +
      copy.trigger + '</span><kbd>/</kbd>';
    headerTools.insertBefore(trigger, headerTools.querySelector(".language-switch"));

    const dialog = document.createElement("dialog");
    dialog.className = "site-search-dialog";
    dialog.setAttribute("aria-labelledby", "siteSearchHeading");
    dialog.innerHTML =
      '<div class="site-search-panel">' +
        '<div class="site-search-head"><div><p class="site-search-kicker">' + copy.kicker +
        '</p><h2 class="site-search-heading" id="siteSearchHeading">' + copy.heading +
        '</h2></div><button class="site-search-close" type="button" data-search-close aria-label="' +
        copy.closeLabel + '">' + copy.close + '</button></div>' +
        '<label class="site-search-field"><span class="site-search-field-icon" aria-hidden="true">⌕</span>' +
        '<input class="site-search-input" type="search" autocomplete="off" spellcheck="false" placeholder="' +
        copy.placeholder + '" aria-label="' + copy.placeholder + '"></label>' +
        '<p class="site-search-status" role="status" aria-live="polite">' + copy.hint + '</p>' +
        '<div class="site-search-results" role="listbox" aria-label="' + copy.trigger + '"></div>' +
        '<div class="site-search-footer"><span>' + copy.footer +
        '</span><span>ACCANTHIS / DUSKY</span></div></div>';
    document.body.appendChild(dialog);

    const input = dialog.querySelector(".site-search-input");
    const status = dialog.querySelector(".site-search-status");
    const results = dialog.querySelector(".site-search-results");
    const closeButton = dialog.querySelector("[data-search-close]");
    let indexPromise = null;
    let searchIndex = [];

    const normalize = (value) => String(value || "")
      .toLocaleLowerCase(isEnglish ? "en" : "pt-BR")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ")
      .trim();

    function makeResult(entry) {
      const link = document.createElement("a");
      link.className = "site-search-result";
      link.href = entry.href;
      link.setAttribute("role", "option");

      const icon = document.createElement("span");
      icon.className = "site-search-result-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = entry.title.slice(0, 1).toUpperCase();

      const body = document.createElement("span");
      body.className = "site-search-result-copy";

      const title = document.createElement("strong");
      title.className = "site-search-result-title";
      title.textContent = entry.title;

      const excerpt = document.createElement("span");
      excerpt.className = "site-search-result-excerpt";
      excerpt.textContent = entry.excerpt || entry.keywords;

      const arrow = document.createElement("span");
      arrow.className = "site-search-result-arrow";
      arrow.setAttribute("aria-hidden", "true");
      arrow.textContent = "↗";

      body.append(title, excerpt);
      link.append(icon, body, arrow);
      return link;
    }

    function renderResults() {
      const query = normalize(input.value);
      const terms = query.split(" ").filter(Boolean);
      const ranked = searchIndex.map((entry) => {
        const title = normalize(entry.title);
        const keywordText = normalize(entry.keywords);
        const content = normalize(entry.title + " " + entry.keywords + " " + entry.content);
        let score = 0;
        if (query && title === query) score += 100;
        if (query && title.startsWith(query)) score += 45;
        if (query && title.includes(query)) score += 28;
        for (const term of terms) {
          if (title.includes(term)) score += 12;
          if (keywordText.includes(term)) score += 6;
          if (content.includes(term)) score += 2;
        }
        return { entry, score };
      }).filter((item) => !query || item.score > 0)
        .sort((a, b) => b.score - a.score);

      const visible = ranked.slice(0, 8);
      results.replaceChildren();

      if (!visible.length) {
        const empty = document.createElement("div");
        empty.className = "site-search-empty";
        empty.textContent = copy.noResults;
        results.appendChild(empty);
        status.textContent = copy.resultCount(0);
        return;
      }

      visible.forEach((item) => results.appendChild(makeResult(item.entry)));
      status.textContent = query ? copy.resultCount(visible.length) : copy.hint;
    }

    async function buildIndex() {
      if (indexPromise) return indexPromise;
      indexPromise = Promise.all(pages.map(async (page) => {
        try {
          const url = new URL(page.href, window.location.href);
          let source;
          if (url.pathname === window.location.pathname) {
            source = document;
          } else {
            const response = await fetch(url.href, { credentials: "same-origin" });
            if (!response.ok) throw new Error("Page request failed: " + response.status);
            const html = await response.text();
            source = new DOMParser().parseFromString(html, "text/html");
          }
          const main = source.querySelector("main") || source.body;
          const text = (main.innerText || main.textContent || "").replace(/\s+/g, " ").trim();
          const paragraphs = Array.from(main.querySelectorAll("p"))
            .map((paragraph) => (paragraph.innerText || paragraph.textContent || "").replace(/\s+/g, " ").trim())
            .filter(Boolean);
          return {
            ...page,
            content: text,
            excerpt: paragraphs.find((paragraph) => paragraph.length > 24) || text.slice(0, 150)
          };
        } catch {
          return { ...page, content: page.keywords, excerpt: page.keywords };
        }
      }));
      searchIndex = await indexPromise;
      return searchIndex;
    }

    function openSearch() {
      if (!dialog.open) dialog.showModal();
      trigger.setAttribute("aria-expanded", "true");
      input.value = "";
      status.textContent = copy.loading;
      results.replaceChildren();
      buildIndex().then(renderResults);
      window.setTimeout(() => input.focus(), 20);
    }

    trigger.addEventListener("click", openSearch);
    closeButton.addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => {
      trigger.setAttribute("aria-expanded", "false");
      trigger.focus();
    });
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
    input.addEventListener("input", renderResults);
    input.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown") {
        const first = results.querySelector(".site-search-result");
        if (first) {
          event.preventDefault();
          first.focus();
        }
      }
    });
    dialog.addEventListener("keydown", (event) => {
      if (!["ArrowDown", "ArrowUp"].includes(event.key)) return;
      const links = Array.from(results.querySelectorAll(".site-search-result"));
      if (!links.length || !event.target.matches(".site-search-result")) return;
      event.preventDefault();
      const current = links.indexOf(event.target);
      const next = event.key === "ArrowDown"
        ? (current + 1) % links.length
        : (current - 1 + links.length) % links.length;
      links[next].focus();
    });

    document.addEventListener("keydown", (event) => {
      const target = event.target;
      const typing = target && (
        target.isContentEditable ||
        /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)
      );
      const shortcut = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k";
      if ((event.key === "/" && !typing) || shortcut) {
        event.preventDefault();
        if (!dialog.open) openSearch();
      }
    });
  }


  function initialize() {
    applyForsakenTextEffect();
    initializeSlideshow();
    initializeRevealEffects();
    initializeContentsNavigation();
    loadRobloxAvatar();
    initializeScrollProgress();
    initializePointerEffects();
    initializeHeroPointerDepth();
    initializeSiteSearch();
    document.documentElement.classList.add("js-ready");
  }

  initialize();
})();
