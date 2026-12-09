/**
 * CATTE Roblox Media + Doodle Worker
 *
 * Existing Roblox routes (kept compatible):
 *   GET /roblox/{userId}
 *   GET /roblox/game-icons?placeIds={id1},{id2},...
 *   GET /health
 *
 * Doodle routes:
 *   POST /doodles                         Submit a drawing for review
 *   GET  /doodles                         List approved drawings
 *   GET  /doodles/admin/drawings          List drawings (Bearer admin token)
 *   POST /doodles/admin/review             Approve or reject (Bearer admin token)
 *
 * Required Worker bindings/secrets:
 *   DB                         D1 binding to dusky-doodles
 *   DOODLE_ADMIN_TOKEN         Secret used by the private moderation endpoints
 *   DOODLE_RATE_LIMIT_SECRET   Separate secret used to HMAC visitor IPs
 *
 * Doodle payload format:
 *   { version: 1, strokes: [{ color: "#RRGGBB", size: 0.01,
 *      points: [{ x: 0.1, y: 0.2 }, ...] }, ...] }
 *   Point coordinates and stroke size are normalized to the 0..1 range.
 */

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Max-Age": "86400",
  "X-Content-Type-Options": "nosniff",
};

const ROBLOX_THUMBNAILS = "https://thumbnails.roblox.com";
const MAX_PLACE_IDS = 25;
const MAX_ID = 9223372036854775807n;
const UPSTREAM_TIMEOUT_MS = 10000;

const MAX_DRAWING_BYTES = 200000;
const MAX_STROKES = 100;
const MAX_POINTS = 3000;
const MAX_GALLERY_ITEMS = 50;
const SUBMISSIONS_PER_HOUR = 5;

function jsonResponse(data, status = 200, cacheControl = "no-store") {
  const headers = new Headers(CORS_HEADERS);
  headers.set("Content-Type", "application/json; charset=utf-8");
  headers.set("Cache-Control", cacheControl);
  return new Response(JSON.stringify(data), { status, headers });
}

function errorResponse(message, status = 400, extra = {}) {
  return jsonResponse({ error: message, ...extra }, status);
}

function isValidRobloxId(value) {
  if (typeof value !== "string" || !/^[1-9]\d{0,18}$/.test(value)) {
    return false;
  }
  try {
    return BigInt(value) <= MAX_ID;
  } catch {
    return false;
  }
}

function parsePlaceIds(searchParams) {
  const rawValues = searchParams.getAll("placeIds");
  if (rawValues.length === 0) {
    return { error: "Missing required query parameter: placeIds." };
  }

  const values = rawValues
    .flatMap(value => value.split(","))
    .map(value => value.trim())
    .filter(Boolean);

  if (values.length === 0) {
    return { error: "Provide at least one numeric Place ID." };
  }

  if (values.length > MAX_PLACE_IDS) {
    return {
      error: "A maximum of " + MAX_PLACE_IDS + " Place IDs is allowed per request.",
      received: values.length,
    };
  }

  const invalidIds = values.filter(id => !isValidRobloxId(id));
  if (invalidIds.length > 0) {
    return {
      error: "Every Place ID must be a positive Roblox numeric ID.",
      invalidPlaceIds: invalidIds.slice(0, 10),
    };
  }

  const placeIds = [...new Set(values)].sort((a, b) => {
    const left = BigInt(a);
    const right = BigInt(b);
    return left < right ? -1 : left > right ? 1 : 0;
  });

  if (placeIds.length > MAX_PLACE_IDS) {
    return {
      error: "A maximum of " + MAX_PLACE_IDS + " Place IDs is allowed per request.",
      received: placeIds.length,
    };
  }

  return { placeIds };
}

function makeCacheKey(requestUrl, cachePath, query = "") {
  const url = new URL(cachePath, requestUrl.origin);
  if (query) url.search = query;
  return new Request(url.toString(), { method: "GET" });
}

async function fetchRobloxJson(url) {
  const upstream = await fetch(url.toString(), {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
  });

  if (!upstream.ok) {
    throw new Error("Roblox thumbnail API returned HTTP " + upstream.status + ".");
  }

  return await upstream.json();
}

async function handleAvatar(requestUrl, userId, ctx) {
  const cacheKey = makeCacheKey(
    requestUrl,
    "/__cache/roblox/v1/avatar-headshot/" + userId
  );

  const cached = await caches.default.match(cacheKey);
  if (cached) return cached;

  const robloxUrl = new URL(ROBLOX_THUMBNAILS + "/v1/users/avatar-headshot");
  robloxUrl.searchParams.set("userIds", userId);
  robloxUrl.searchParams.set("size", "150x150");
  robloxUrl.searchParams.set("format", "Png");
  robloxUrl.searchParams.set("isCircular", "false");
  robloxUrl.searchParams.set("thumbnailType", "HeadShot");

  try {
    const payload = await fetchRobloxJson(robloxUrl);
    const item = Array.isArray(payload && payload.data)
      ? payload.data.find(entry => String(entry.targetId) === userId) || payload.data[0]
      : null;

    const imageUrl = typeof (item && item.imageUrl) === "string" ? item.imageUrl : null;
    const state = typeof (item && item.state) === "string" ? item.state : "NoData";
    const ttl = imageUrl ? 900 : 30;

    const response = jsonResponse(
      { userId, state, imageUrl },
      200,
      "public, max-age=" + ttl + ", s-maxage=" + ttl
    );

    ctx.waitUntil(caches.default.put(cacheKey, response.clone()).catch(() => {}));
    return response;
  } catch (error) {
    return errorResponse(
      "Could not retrieve the Roblox avatar thumbnail.",
      502,
      { details: error instanceof Error ? error.message : "Unknown upstream error." }
    );
  }
}

async function handleGameIcons(requestUrl, ctx) {
  const parsed = parsePlaceIds(requestUrl.searchParams);
  if (parsed.error) {
    return errorResponse(parsed.error, 400, {
      ...(parsed.invalidPlaceIds ? { invalidPlaceIds: parsed.invalidPlaceIds } : {}),
      ...(parsed.received ? { received: parsed.received } : {}),
    });
  }

  const placeIds = parsed.placeIds;
  const cacheQuery = new URLSearchParams({ placeIds: placeIds.join(",") }).toString();
  const cacheKey = makeCacheKey(requestUrl, "/__cache/roblox/v1/game-icons", cacheQuery);

  const cached = await caches.default.match(cacheKey);
  if (cached) return cached;

  const robloxUrl = new URL(ROBLOX_THUMBNAILS + "/v1/places/gameicons");
  robloxUrl.searchParams.set("placeIds", placeIds.join(","));
  robloxUrl.searchParams.set("returnPolicy", "PlaceHolder");
  robloxUrl.searchParams.set("size", "512x512");
  robloxUrl.searchParams.set("format", "Png");
  robloxUrl.searchParams.set("isCircular", "false");

  try {
    const payload = await fetchRobloxJson(robloxUrl);
    const upstreamItems = Array.isArray(payload && payload.data) ? payload.data : [];
    const byPlaceId = new Map(upstreamItems.map(item => [String(item.targetId), item]));

    const data = placeIds.map(placeId => {
      const item = byPlaceId.get(placeId);
      const rawImageUrl = typeof (item && item.imageUrl) === "string" ? item.imageUrl : null;
      let imageUrl = null;

      if (rawImageUrl) {
        try {
          const parsedUrl = new URL(rawImageUrl);
          if (parsedUrl.protocol === "https:") imageUrl = parsedUrl.toString();
        } catch {
          imageUrl = null;
        }
      }

      return {
        placeId,
        state: typeof (item && item.state) === "string" ? item.state : "NoData",
        imageUrl,
      };
    });

    const missingPlaceIds = data.filter(item => !item.imageUrl).map(item => item.placeId);
    const ttl = missingPlaceIds.length === 0 ? 900 : 60;
    const response = jsonResponse(
      { placeIds, data, missingPlaceIds },
      200,
      "public, max-age=" + Math.min(ttl, 300) + ", s-maxage=" + ttl
    );

    ctx.waitUntil(caches.default.put(cacheKey, response.clone()).catch(() => {}));
    return response;
  } catch (error) {
    return errorResponse(
      "Could not retrieve Roblox game icons.",
      502,
      { details: error instanceof Error ? error.message : "Unknown upstream error." }
    );
  }
}

function isFiniteNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function validateDrawing(drawing) {
  if (!drawing || typeof drawing !== "object" || Array.isArray(drawing)) {
    return "Drawing must be a JSON object.";
  }
  if (drawing.version !== 1 || !Array.isArray(drawing.strokes)) {
    return "Drawing format is invalid. Expected version 1 with a strokes array.";
  }
  if (drawing.strokes.length < 1 || drawing.strokes.length > MAX_STROKES) {
    return "A drawing must contain between 1 and " + MAX_STROKES + " strokes.";
  }

  let pointCount = 0;
  for (const stroke of drawing.strokes) {
    if (!stroke || typeof stroke !== "object" || Array.isArray(stroke)) {
      return "Each stroke must be an object.";
    }
    if (typeof stroke.color !== "string" || !/^#[0-9a-fA-F]{6}$/.test(stroke.color)) {
      return "Stroke colors must use six-digit hexadecimal values.";
    }
    if (!isFiniteNumber(stroke.size) || stroke.size <= 0 || stroke.size > 0.15) {
      return "Stroke size must be greater than 0 and no more than 0.15.";
    }
    if (!Array.isArray(stroke.points) || stroke.points.length < 1) {
      return "Each stroke must contain at least one point.";
    }

    pointCount += stroke.points.length;
    if (pointCount > MAX_POINTS) {
      return "A drawing may contain no more than " + MAX_POINTS + " points.";
    }

    for (const point of stroke.points) {
      if (!point || typeof point !== "object" || Array.isArray(point) ||
          !isFiniteNumber(point.x) || !isFiniteNumber(point.y) ||
          point.x < 0 || point.x > 1 || point.y < 0 || point.y > 1) {
        return "Point coordinates must be normalized numbers between 0 and 1.";
      }
    }
  }

  return null;
}

async function readJsonBody(request, maxBytes) {
  const contentLength = Number(request.headers.get("Content-Length") || 0);
  if (contentLength > maxBytes) {
    return { error: "Request body is too large.", status: 413 };
  }

  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > maxBytes) {
    return { error: "Request body is too large.", status: 413 };
  }

  try {
    return { value: JSON.parse(text) };
  } catch {
    return { error: "Request body must contain valid JSON.", status: 400 };
  }
}

async function hashVisitorIp(ipAddress, secret) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(ipAddress));
  return Array.from(new Uint8Array(signature))
    .map(byte => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function enforceSubmissionLimit(request, env) {
  if (!env.DOODLE_RATE_LIMIT_SECRET) {
    return { response: errorResponse("Doodle submissions are not configured yet.", 503) };
  }

  const ipAddress = request.headers.get("CF-Connecting-IP") || "unknown";
  const visitorHash = await hashVisitorIp(ipAddress, env.DOODLE_RATE_LIMIT_SECRET);

  const countResult = await env.DB.prepare(
    "SELECT COUNT(*) AS total FROM drawing_rate_limits " +
    "WHERE visitor_hash = ? AND created_at >= datetime('now', '-1 hour')"
  ).bind(visitorHash).first();

  const total = Number(countResult && countResult.total || 0);
  if (total >= SUBMISSIONS_PER_HOUR) {
    return {
      response: errorResponse(
        "Submission limit reached. Please try again later.",
        429,
        { retryAfterSeconds: 3600 }
      ),
    };
  }

  await env.DB.prepare(
    "INSERT INTO drawing_rate_limits (visitor_hash) VALUES (?)"
  ).bind(visitorHash).run();

  // Periodic cleanup keeps the rate-limit table small; no raw IP is stored.
  await env.DB.prepare(
    "DELETE FROM drawing_rate_limits WHERE created_at < datetime('now', '-1 day')"
  ).run();

  return { visitorHash };
}

async function handleDoodleSubmission(request, env) {
  if (!env.DB) return errorResponse("Doodle database binding DB is missing.", 503);

  const body = await readJsonBody(request, MAX_DRAWING_BYTES);
  if (body.error) return errorResponse(body.error, body.status);

  const drawing = body.value && body.value.drawing ? body.value.drawing : body.value;
  const validationError = validateDrawing(drawing);
  if (validationError) return errorResponse(validationError, 400);

  let drawingData;
  try {
    drawingData = JSON.stringify(drawing);
  } catch {
    return errorResponse("Could not read drawing data.", 400);
  }

  if (new TextEncoder().encode(drawingData).byteLength > MAX_DRAWING_BYTES) {
    return errorResponse("Drawing data exceeds the 200 KB limit.", 413);
  }

  try {
    const rateLimit = await enforceSubmissionLimit(request, env);
    if (rateLimit.response) return rateLimit.response;

    const id = crypto.randomUUID();
    await env.DB.prepare(
      "INSERT INTO drawings (id, drawing_data, status) VALUES (?, ?, 'pending')"
    ).bind(id, drawingData).run();

    return jsonResponse({ ok: true, id, status: "pending" }, 201);
  } catch {
    return errorResponse("Could not save the drawing. Please try again later.", 500);
  }
}

async function handlePublicGallery(requestUrl, env) {
  if (!env.DB) return errorResponse("Doodle database binding DB is missing.", 503);

  const requestedLimit = Number(requestUrl.searchParams.get("limit") || 30);
  const limit = Number.isInteger(requestedLimit)
    ? Math.max(1, Math.min(requestedLimit, MAX_GALLERY_ITEMS))
    : 30;

  try {
    const result = await env.DB.prepare(
      "SELECT id, drawing_data, created_at FROM drawings " +
      "WHERE status = 'approved' ORDER BY created_at DESC LIMIT ?"
    ).bind(limit).all();

    const items = (result.results || []).map(row => {
      let drawing = null;
      try {
        drawing = JSON.parse(row.drawing_data);
      } catch {
        drawing = null;
      }
      return {
        id: row.id,
        drawing,
        createdAt: row.created_at,
      };
    }).filter(item => item.drawing);

    return jsonResponse(
      { ok: true, drawings: items },
      200,
      "public, max-age=30, s-maxage=60"
    );
  } catch {
    return errorResponse("Could not load the public doodle gallery.", 500);
  }
}

function constantTimeStringEqual(left, right) {
  const encoder = new TextEncoder();
  const a = encoder.encode(left);
  const b = encoder.encode(right);
  let difference = a.length ^ b.length;
  const length = Math.max(a.length, b.length);
  for (let i = 0; i < length; i += 1) {
    difference |= (a[i] || 0) ^ (b[i] || 0);
  }
  return difference === 0;
}

function isAdminAuthorized(request, env) {
  if (!env.DOODLE_ADMIN_TOKEN) return false;
  const authorization = request.headers.get("Authorization") || "";
  const prefix = "Bearer ";
  if (!authorization.startsWith(prefix)) return false;
  return constantTimeStringEqual(authorization.slice(prefix.length), env.DOODLE_ADMIN_TOKEN);
}

async function handleAdminDrawings(requestUrl, env) {
  if (!env.DB) return errorResponse("Doodle database binding DB is missing.", 503);

  const requestedStatus = requestUrl.searchParams.get("status") || "pending";
  const allowedStatuses = ["pending", "approved", "rejected"];
  if (!allowedStatuses.includes(requestedStatus)) {
    return errorResponse("Status must be pending, approved, or rejected.", 400);
  }

  try {
    const result = await env.DB.prepare(
      "SELECT id, drawing_data, status, created_at, reviewed_at FROM drawings " +
      "WHERE status = ? ORDER BY created_at ASC LIMIT 100"
    ).bind(requestedStatus).all();

    const items = (result.results || []).map(row => {
      let drawing = null;
      try {
        drawing = JSON.parse(row.drawing_data);
      } catch {
        drawing = null;
      }
      return {
        id: row.id,
        drawing,
        status: row.status,
        createdAt: row.created_at,
        reviewedAt: row.reviewed_at,
      };
    }).filter(item => item.drawing);

    return jsonResponse({ ok: true, drawings: items });
  } catch {
    return errorResponse("Could not load moderation queue.", 500);
  }
}

async function handleAdminReview(request, env) {
  if (!env.DB) return errorResponse("Doodle database binding DB is missing.", 503);

  const body = await readJsonBody(request, 4096);
  if (body.error) return errorResponse(body.error, body.status);

  const id = body.value && body.value.id;
  const status = body.value && body.value.status;
  if (typeof id !== "string" || id.length < 1 || id.length > 80) {
    return errorResponse("A valid drawing id is required.", 400);
  }
  if (status !== "approved" && status !== "rejected") {
    return errorResponse("Review status must be approved or rejected.", 400);
  }

  try {
    const result = await env.DB.prepare(
      "UPDATE drawings SET status = ?, reviewed_at = CURRENT_TIMESTAMP WHERE id = ?"
    ).bind(status, id).run();

    if (!result.meta || result.meta.changes === 0) {
      return errorResponse("Drawing not found.", 404);
    }

    return jsonResponse({ ok: true, id, status });
  } catch {
    return errorResponse("Could not update drawing review status.", 500);
  }
}

export default {
  async fetch(request, env, ctx) {
    const requestUrl = new URL(request.url);
    const pathname = requestUrl.pathname.replace(/\/+$/, "") || "/";

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (pathname === "/" || pathname === "/health") {
      if (request.method !== "GET") {
        return errorResponse("Method not allowed.", 405);
      }
      return jsonResponse({
        ok: true,
        service: "CATTE Roblox Media + Doodle Worker",
        endpoints: {
          health: "/health",
          avatar: "/roblox/{userId}",
          gameIcons: "/roblox/game-icons?placeIds={placeId1},{placeId2}",
          doodleSubmit: "POST /doodles",
          doodleGallery: "GET /doodles",
          doodleModeration: "GET /doodles/admin/drawings",
          doodleReview: "POST /doodles/admin/review",
        },
      }, 200, "public, max-age=30");
    }

    if (pathname === "/roblox/game-icons" || pathname === "/roblox/games/icons") {
      if (request.method !== "GET") return errorResponse("Method not allowed. Use GET.", 405);
      return handleGameIcons(requestUrl, ctx);
    }

    const avatarMatch = pathname.match(/^\/roblox\/(\d{1,19})$/);
    if (avatarMatch) {
      if (request.method !== "GET") return errorResponse("Method not allowed. Use GET.", 405);
      const userId = avatarMatch[1];
      if (!isValidRobloxId(userId)) {
        return errorResponse("The Roblox user ID must be a positive int64 number.", 400);
      }
      return handleAvatar(requestUrl, userId, ctx);
    }

    if (pathname === "/doodles" || pathname === "/doodles/submit") {
      if (request.method === "GET") return handlePublicGallery(requestUrl, env);
      if (request.method === "POST") return handleDoodleSubmission(request, env);
      return errorResponse("Method not allowed. Use GET or POST.", 405);
    }

    if (pathname === "/doodles/admin/drawings") {
      if (request.method !== "GET") return errorResponse("Method not allowed. Use GET.", 405);
      if (!isAdminAuthorized(request, env)) {
        return errorResponse("Unauthorized.", 401);
      }
      return handleAdminDrawings(requestUrl, env);
    }

    if (pathname === "/doodles/admin/review") {
      if (request.method !== "POST") return errorResponse("Method not allowed. Use POST.", 405);
      if (!isAdminAuthorized(request, env)) {
        return errorResponse("Unauthorized.", 401);
      }
      return handleAdminReview(request, env);
    }

    return errorResponse("Endpoint not found.", 404, {
      availableEndpoints: [
        "GET /health",
        "GET /roblox/{userId}",
        "GET /roblox/game-icons?placeIds={id1},{id2}",
        "GET /doodles",
        "POST /doodles",
        "GET /doodles/admin/drawings (Bearer token)",
        "POST /doodles/admin/review (Bearer token)",
      ],
    });
  },
};
