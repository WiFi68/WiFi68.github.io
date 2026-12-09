(function () {
  "use strict";

  const language = document.documentElement.lang.toLowerCase().startsWith("en") ? "en" : "pt";
  const copy = language === "en"
    ? { title: "Found a tiny art corner?", sub: "LEAVE A DOODLE", aria: "Open the Doodle Corner" }
    : { title: "Achou um cantinho de arte?", sub: "DEIXE UM RABISCO", aria: "Abrir o Cantinho dos Rabiscos" };

  const placements = [
    { top: "27%", left: "12px", tilt: "-2deg" },
    { top: "43%", right: "12px", tilt: "2deg" },
    { bottom: "15%", left: "16px", tilt: "1.5deg" },
    { bottom: "25%", right: "14px", tilt: "-1.5deg" },
    { top: "18%", right: "18px", tilt: "2deg" },
    { bottom: "9%", left: "48%", tilt: "-2deg" }
  ];

  const link = document.createElement("a");
  link.className = "doodle-discovery";
  link.href = language === "en" ? "doodles.html" : "doodles.html";
  link.setAttribute("aria-label", copy.aria);
  link.innerHTML =
    '<span class="doodle-discovery-mark" aria-hidden="true">✎</span>' +
    '<span class="doodle-discovery-copy"><strong>' + copy.title + '</strong>' +
    '<small>' + copy.sub + '</small></span>';

  const placement = placements[Math.floor(Math.random() * placements.length)];
  Object.keys(placement).forEach(function (key) {
    if (key === "tilt") link.style.setProperty("--doodle-tilt", placement[key]);
    else link.style[key] = placement[key];
  });

  document.body.appendChild(link);
})();