(function () {
  "use strict";

  const API = "https://mute-block-ffb9.maykonvinicius351.workers.dev";
  const tokenInput = document.getElementById("admin-token");
  const loadButton = document.getElementById("admin-load");
  const refreshButton = document.getElementById("admin-refresh");
  const status = document.getElementById("admin-status");
  const container = document.getElementById("admin-drawings");
  let adminToken = "";

  function setStatus(message, kind) {
    status.textContent = message;
    status.dataset.kind = kind || "info";
  }

  function drawPreview(drawing, canvas) {
    const context = canvas.getContext("2d");
    const rect = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round((rect.width || 320) * ratio);
    const height = Math.round((rect.height || 180) * ratio);
    canvas.width = width;
    canvas.height = height;
    context.fillStyle = "#fff";
    context.fillRect(0, 0, width, height);

    if (!drawing || !Array.isArray(drawing.strokes)) return;
    drawing.strokes.forEach(function (stroke) {
      if (!stroke.points || !stroke.points.length) return;
      context.strokeStyle = stroke.color;
      context.fillStyle = stroke.color;
      context.lineWidth = Math.max(1, stroke.size * Math.min(width, height));
      context.lineCap = "round";
      context.lineJoin = "round";
      if (stroke.points.length === 1) {
        const point = stroke.points[0];
        context.beginPath();
        context.arc(point.x * width, point.y * height, context.lineWidth / 2, 0, Math.PI * 2);
        context.fill();
        return;
      }
      context.beginPath();
      context.moveTo(stroke.points[0].x * width, stroke.points[0].y * height);
      for (let i = 1; i < stroke.points.length; i += 1) {
        context.lineTo(stroke.points[i].x * width, stroke.points[i].y * height);
      }
      context.stroke();
    });
  }

  async function review(id, decision, button) {
    button.disabled = true;
    try {
      const response = await fetch(API + "/doodles/admin/review", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + adminToken
        },
        body: JSON.stringify({ id: id, status: decision })
      });
      const result = await response.json().catch(function () { return {}; });
      if (!response.ok) throw new Error(result.error || "Review failed.");
      setStatus(decision === "approved" ? "Drawing approved and added to the public wall." : "Drawing rejected.", "success");
      await loadQueue();
    } catch (error) {
      setStatus(error.message || "Could not update this drawing.", "error");
      button.disabled = false;
    }
  }

  async function loadQueue() {
    if (!adminToken) {
      setStatus("Enter the admin token first.", "error");
      return;
    }
    loadButton.disabled = true;
    refreshButton.disabled = true;
    container.innerHTML = '<p class="admin-empty">Loading pending drawings…</p>';
    try {
      const response = await fetch(API + "/doodles/admin/drawings?status=pending", {
        headers: { "Authorization": "Bearer " + adminToken },
        cache: "no-store"
      });
      const result = await response.json().catch(function () { return {}; });
      if (!response.ok) throw new Error(result.error || "Could not load the moderation queue.");
      container.replaceChildren();

      if (!Array.isArray(result.drawings) || result.drawings.length === 0) {
        const empty = document.createElement("p");
        empty.className = "admin-empty";
        empty.textContent = "The queue is empty. Nothing to review right now.";
        container.appendChild(empty);
      } else {
        result.drawings.forEach(function (item) {
          const card = document.createElement("article");
          card.className = "admin-card";

          const preview = document.createElement("canvas");
          preview.setAttribute("aria-label", "Anonymous submitted drawing");
          card.appendChild(preview);
          const meta = document.createElement("div");
          meta.className = "admin-card-meta";
          const idLabel = document.createElement("span");
          idLabel.textContent = String(item.id).slice(0, 8);
          const dateLabel = document.createElement("span");
          dateLabel.textContent = item.createdAt || "";
          meta.append(idLabel, dateLabel);
          card.appendChild(meta);

          const actions = document.createElement("div");
          actions.className = "admin-review-actions";
          const approve = document.createElement("button");
          approve.type = "button";
          approve.textContent = "Approve";
          approve.addEventListener("click", function () { review(item.id, "approved", approve); });
          const reject = document.createElement("button");
          reject.type = "button";
          reject.className = "reject";
          reject.textContent = "Reject";
          reject.addEventListener("click", function () { review(item.id, "rejected", reject); });
          actions.append(approve, reject);
          card.appendChild(actions);
          container.appendChild(card);
          drawPreview(item.drawing, preview);
        });
      }
      refreshButton.disabled = false;
      setStatus("Queue loaded. " + result.drawings.length + " pending drawing(s).", "success");
    } catch (error) {
      container.innerHTML = '<p class="admin-empty">The moderation queue could not be loaded.</p>';
      setStatus(error.message || "Could not connect to the Worker.", "error");
      adminToken = "";
    } finally {
      loadButton.disabled = false;
      refreshButton.disabled = false;
    }
  }

  loadButton.addEventListener("click", function () {
    adminToken = tokenInput.value.trim();
    loadQueue();
  });
  refreshButton.addEventListener("click", loadQueue);
  tokenInput.addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
      adminToken = tokenInput.value.trim();
      loadQueue();
    }
  });

  // The token is intentionally never written to localStorage, sessionStorage, or the URL.
})();