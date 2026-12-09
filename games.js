(function () {
  "use strict";

  // This Worker bridges CATTE to Roblox's official Thumbnails API.
  // The HTML keeps its existing thumbnail URLs as fallbacks, so the page
  // still has artwork if Roblox or the Worker is temporarily unavailable.
  const ICONS_ENDPOINT =
    "https://mute-block-ffb9.maykonvinicius351.workers.dev/roblox/game-icons";
  const MAX_IDS_PER_REQUEST = 25;
  const REQUEST_TIMEOUT_MS = 10000;

  const imageElements = Array.from(
    document.querySelectorAll("img[data-roblox-place-id]")
  );

  if (!imageElements.length) return;

  function isValidPlaceId(value) {
    return typeof value === "string" && /^\d{1,20}$/.test(value);
  }

  function isTrustedRobloxImageUrl(value) {
    if (typeof value !== "string" || !value) return false;

    try {
      const url = new URL(value);
      return (
        url.protocol === "https:" &&
        (url.hostname === "rbxcdn.com" || url.hostname.endsWith(".rbxcdn.com"))
      );
    } catch (_error) {
      return false;
    }
  }

  function splitIntoBatches(values, batchSize) {
    const batches = [];
    for (let index = 0; index < values.length; index += batchSize) {
      batches.push(values.slice(index, index + batchSize));
    }
    return batches;
  }

  async function requestBatch(placeIds) {
    const requestUrl = new URL(ICONS_ENDPOINT);
    requestUrl.searchParams.set("placeIds", placeIds.join(","));

    const controller = new AbortController();
    const timeoutId = window.setTimeout(
      function () {
        controller.abort();
      },
      REQUEST_TIMEOUT_MS
    );

    try {
      const response = await fetch(requestUrl.toString(), {
        method: "GET",
        mode: "cors",
        credentials: "omit",
        headers: { Accept: "application/json" },
        signal: controller.signal,
        cache: "default"
      });

      if (!response.ok) {
        throw new Error("Game icon service returned HTTP " + response.status);
      }

      const payload = await response.json();
      if (!payload || !Array.isArray(payload.data)) {
        throw new Error("Game icon service returned an unexpected response.");
      }

      const icons = new Map();

      payload.data.forEach(function (item) {
        if (!item || typeof item !== "object") return;

        const placeId = String(item.placeId || "");
        if (
          !isValidPlaceId(placeId) ||
          item.state !== "Completed" ||
          !isTrustedRobloxImageUrl(item.imageUrl)
        ) {
          return;
        }

        icons.set(placeId, item.imageUrl);
      });

      return icons;
    } finally {
      window.clearTimeout(timeoutId);
    }
  }

  async function loadLiveGameIcons() {
    const placeIds = Array.from(
      new Set(
        imageElements
          .map(function (image) {
            return String(image.dataset.robloxPlaceId || "");
          })
          .filter(isValidPlaceId)
      )
    );

    if (!placeIds.length) return;

    const batches = splitIntoBatches(placeIds, MAX_IDS_PER_REQUEST);
    const results = await Promise.all(
      batches.map(function (batch) {
        return requestBatch(batch).catch(function (error) {
          // Keep the existing HTML image as a fallback for this batch.
          console.warn("[CATTE] Could not refresh Roblox game icons:", error);
          return new Map();
        });
      })
    );

    const liveIcons = new Map();
    results.forEach(function (batchResult) {
      batchResult.forEach(function (imageUrl, placeId) {
        liveIcons.set(placeId, imageUrl);
      });
    });

    imageElements.forEach(function (image) {
      const placeId = String(image.dataset.robloxPlaceId || "");
      const imageUrl = liveIcons.get(placeId);

      if (!imageUrl) {
        image.dataset.thumbnailStatus = "fallback";
        return;
      }

      // Preserve fallback markup; only replace the src after a valid live
      // Roblox CDN URL has been returned by the Worker.
      image.src = imageUrl;
      image.dataset.thumbnailStatus = "live";
    });
  }

  loadLiveGameIcons();
})();
