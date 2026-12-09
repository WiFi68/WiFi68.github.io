(function () {
  "use strict";

  const API = "https://mute-block-ffb9.maykonvinicius351.workers.dev";
  const english = document.documentElement.lang.toLowerCase().startsWith("en");
  const copy = english ? {
    undo: "Undo", clear: "Clear", submit: "Send for review",
    color: "COLOR", size: "BRUSH", empty: "Nothing here yet. Be the first to leave a doodle!",
    loading: "Loading the gallery…", galleryError: "The gallery couldn't be loaded right now.",
    queued: "Your doodle is in the review queue. Thanks for drawing!",
    sending: "Sending your doodle…", drawFirst: "Draw something before sending it.",
    tooMuch: "This drawing is getting a little too detailed. Try fewer strokes.",
    rate: "You've reached the submission limit for now. Please try again later.",
    failed: "Couldn't send your doodle. Please try again.",
    note: "Submissions are anonymous and stay private until approved. Please keep it friendly.",
    gallery: "THE COMMUNITY WALL", latest: "RECENTLY APPROVED", strokes: "A LITTLE PIECE OF THE WALL"
  } : {
    undo: "Desfazer", clear: "Limpar", submit: "Enviar para revisão",
    color: "COR", size: "PINCEL", empty: "Ainda não há nada por aqui. Seja a primeira pessoa a deixar um rabisco!",
    loading: "Carregando a galeria…", galleryError: "Não foi possível carregar a galeria agora.",
    queued: "Seu rabisco entrou na fila de revisão. Valeu por desenhar!",
    sending: "Enviando seu rabisco…", drawFirst: "Desenhe alguma coisa antes de enviar.",
    tooMuch: "Esse desenho está ficando detalhado demais. Tente usar menos traços.",
    rate: "Você atingiu o limite de envios por enquanto. Tente novamente mais tarde.",
    failed: "Não foi possível enviar seu rabisco. Tente novamente.",
    note: "Os envios são anônimos e ficam privados até serem aprovados. Mantenha o respeito.",
    gallery: "MURAL DA COMUNIDADE", latest: "APROVADOS RECENTEMENTE", strokes: "UM PEDACINHO DO MURAL"
  };

  const canvas = document.getElementById("doodle-canvas");
  const submitButton = document.getElementById("doodle-submit");
  const undoButton = document.getElementById("doodle-undo");
  const clearButton = document.getElementById("doodle-clear");
  const sizeInput = document.getElementById("doodle-size");
  const status = document.getElementById("doodle-status");
  const gallery = document.getElementById("doodle-gallery");
  if (!canvas || !submitButton || !gallery) return;

  const context = canvas.getContext("2d");
  const strokes = [];
  let currentStroke = null;
  let selectedColor = "#172329";
  let pointCount = 0;

  function clamp(value, min, max) { return Math.min(max, Math.max(min, value)); }

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: clamp((event.clientX - rect.left) / rect.width, 0, 1),
      y: clamp((event.clientY - rect.top) / rect.height, 0, 1)
    };
  }

  function drawStroke(ctx, stroke, width, height) {
    if (!stroke.points || !stroke.points.length) return;
    const minDimension = Math.min(width, height);
    ctx.strokeStyle = stroke.color;
    ctx.fillStyle = stroke.color;
    ctx.lineWidth = Math.max(1, stroke.size * minDimension);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (stroke.points.length === 1) {
      const point = stroke.points[0];
      ctx.beginPath();
      ctx.arc(point.x * width, point.y * height, ctx.lineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    ctx.beginPath();
    ctx.moveTo(stroke.points[0].x * width, stroke.points[0].y * height);
    for (let i = 1; i < stroke.points.length; i += 1) {
      ctx.lineTo(stroke.points[i].x * width, stroke.points[i].y * height);
    }
    ctx.stroke();
  }

  function renderCanvas() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2.5);
    const width = Math.round(rect.width * ratio);
    const height = Math.round(rect.height * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
    strokes.forEach(function (stroke) { drawStroke(context, stroke, width, height); });
    undoButton.disabled = strokes.length === 0;
    clearButton.disabled = strokes.length === 0;
  }

  function setStatus(message, kind) {
    status.textContent = message || "";
    status.dataset.kind = kind || "info";
  }

  function addPoint(point) {
    if (!currentStroke) return;
    const points = currentStroke.points;
    const previous = points[points.length - 1];
    if (previous) {
      const dx = point.x - previous.x;
      const dy = point.y - previous.y;
      if ((dx * dx) + (dy * dy) < 0.000012) return;
    }
    if (pointCount >= 3000) {
      setStatus(copy.tooMuch, "error");
      return;
    }
    points.push(point);
    pointCount += 1;
  }

  canvas.addEventListener("pointerdown", function (event) {
    if (strokes.length >= 100 || pointCount >= 3000) {
      setStatus(copy.tooMuch, "error");
      return;
    }
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    const rect = canvas.getBoundingClientRect();
    const brushPixels = Number(sizeInput.value);
    currentStroke = {
      color: selectedColor,
      size: Math.min(0.15, brushPixels / Math.max(1, Math.min(rect.width, rect.height))),
      points: []
    };
    strokes.push(currentStroke);
    addPoint(canvasPoint(event));
    renderCanvas();
  });

  canvas.addEventListener("pointermove", function (event) {
    if (!currentStroke) return;
    event.preventDefault();
    addPoint(canvasPoint(event));
    renderCanvas();
  });

  function finishStroke() { currentStroke = null; }
  canvas.addEventListener("pointerup", finishStroke);
  canvas.addEventListener("pointercancel", finishStroke);
  canvas.addEventListener("lostpointercapture", finishStroke);

  document.querySelectorAll("[data-doodle-color]").forEach(function (button) {
    button.addEventListener("click", function () {
      selectedColor = button.dataset.doodleColor;
      document.querySelectorAll("[data-doodle-color]").forEach(function (other) {
        other.setAttribute("aria-pressed", String(other === button));
      });
    });
  });

  undoButton.addEventListener("click", function () {
    const removed = strokes.pop();
    if (removed) pointCount -= removed.points.length;
    renderCanvas();
  });

  clearButton.addEventListener("click", function () {
    strokes.length = 0;
    pointCount = 0;
    currentStroke = null;
    renderCanvas();
    setStatus("");
  });

  submitButton.addEventListener("click", async function () {
    if (strokes.length === 0) {
      setStatus(copy.drawFirst, "error");
      return;
    }
    if (currentStroke) finishStroke();

    const drawing = {
      version: 1,
      strokes: strokes.map(function (stroke) {
        return {
          color: stroke.color,
          size: stroke.size,
          points: stroke.points.map(function (point) { return { x: point.x, y: point.y }; })
        };
      })
    };

    submitButton.disabled = true;
    setStatus(copy.sending);
    try {
      const response = await fetch(API + "/doodles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ drawing: drawing })
      });
      const result = await response.json().catch(function () { return {}; });

      if (response.status === 429) throw new Error(copy.rate);
      if (!response.ok) throw new Error(result.error || copy.failed);

      strokes.length = 0;
      pointCount = 0;
      renderCanvas();
      setStatus(copy.queued, "success");
      loadGallery();
    } catch (error) {
      setStatus(error.message || copy.failed, "error");
    } finally {
      submitButton.disabled = false;
    }
  });

  function makePreview(drawing, canvasElement) {
    const ctx = canvasElement.getContext("2d");
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvasElement.getBoundingClientRect();
    const width = Math.round((rect.width || 240) * ratio);
    const height = Math.round((rect.height || 150) * ratio);
    canvasElement.width = width;
    canvasElement.height = height;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, width, height);
    if (drawing && Array.isArray(drawing.strokes)) {
      drawing.strokes.forEach(function (stroke) { drawStroke(ctx, stroke, width, height); });
    }
  }

  async function loadGallery() {
    gallery.innerHTML = '<p class="doodle-empty">' + copy.loading + '</p>';
    try {
      const response = await fetch(API + "/doodles?limit=30", { cache: "no-store" });
      if (!response.ok) throw new Error("Gallery request failed.");
      const result = await response.json();
      gallery.replaceChildren();

      if (!Array.isArray(result.drawings) || result.drawings.length === 0) {
        const empty = document.createElement("p");
        empty.className = "doodle-empty";
        empty.textContent = copy.empty;
        gallery.appendChild(empty);
        return;
      }

      result.drawings.forEach(function (item, index) {
        const card = document.createElement("article");
        card.className = "doodle-gallery-card";
        const preview = document.createElement("canvas");
        preview.setAttribute("aria-label", copy.strokes + " " + (index + 1));
        card.appendChild(preview);
        const label = document.createElement("small");
        label.textContent = copy.latest + " · " + String(index + 1).padStart(2, "0");
        card.appendChild(label);
        gallery.appendChild(card);
        makePreview(item.drawing, preview);
      });
    } catch (error) {
      gallery.innerHTML = "";
      const message = document.createElement("p");
      message.className = "doodle-empty";
      message.textContent = copy.galleryError;
      gallery.appendChild(message);
    }
  }

  if ("ResizeObserver" in window) {
    new ResizeObserver(renderCanvas).observe(canvas);
  } else {
    window.addEventListener("resize", renderCanvas);
  }
  renderCanvas();
  loadGallery();
})();