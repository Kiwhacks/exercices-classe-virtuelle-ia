import compression from "compression";
import express from "express";
import path from "node:path";
import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.disable("x-powered-by");
app.use(compression());
app.use(express.json({ limit: "256kb" }));

// --------- Timing middleware (safe) ----------
app.use((req, res, next) => {
  const start = performance.now();

  const origEnd = res.end;
  let headerSet = false;
  res.end = function (...args) {
    if (!headerSet && !res.headersSent) {
      headerSet = true;
      const ms = performance.now() - start;
      res.setHeader("X-Response-Time", `${ms.toFixed(1)}ms`);
    }
    return origEnd.apply(this, args);
  };

  res.on("finish", () => {
    const ms = performance.now() - start;
    console.log(
      `${req.method} ${req.url} -> ${res.statusCode} (${ms.toFixed(1)}ms)`
    );
  });

  next();
});

// --------- Remote dataset (DummyJSON) ----------
const DUMMY_BASE_URL = process.env.DUMMY_BASE_URL ?? "https://dummyjson.com";
const USER_TARGET = Number.parseInt(process.env.USER_TARGET ?? "100", 10);
const DUMMY_MAX_ID = Number.parseInt(process.env.DUMMY_MAX_ID ?? "208", 10);

function enrichUserSlow(user) {
  const fullNameKey = `${user.firstName} ${user.lastName}`;
  const cityKey = user.city;
  return {
    ...user,
    meta: {
      fullNameKey,
      cityKey,
      badge: user.score > 900 ? "gold" : user.score > 600 ? "silver" : "bronze",
    },
  };
}

const CACHE_TTL_MS = Number.parseInt(process.env.CACHE_TTL_MS ?? "300000", 10);
const FETCH_CONCURRENCY = 10;
// Only the fields we actually use: reduces the upstream payload.
const DUMMY_SELECT = "firstName,lastName,email,address";

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`DummyJSON HTTP ${res.status}`);
  return await res.json();
}

function fetchDummyUserById(id) {
  return fetchJson(`${DUMMY_BASE_URL}/users/${id}?select=${DUMMY_SELECT}`);
}

// Runs `worker` on every item with at most `limit` promises in flight.
async function mapWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let next = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const idx = next++;
      // eslint-disable-next-line no-await-in-loop
      results[idx] = await worker(items[idx]);
    }
  });
  await Promise.all(runners);
  return results;
}

// Raw DummyJSON users by id, cached in memory. Concurrent callers share the
// same in-flight promise, so a burst of requests triggers a single fetch.
let usersCache = { byId: null, expiresAt: 0, promise: null };

async function loadDummyUsers() {
  const neededIds = Array.from(
    { length: Math.min(USER_TARGET, DUMMY_MAX_ID) },
    (_, i) => i + 1
  );
  const byId = new Map();

  // One batch call instead of one call per user.
  try {
    const data = await fetchJson(
      `${DUMMY_BASE_URL}/users?limit=0&select=${DUMMY_SELECT}`
    );
    for (const u of data.users ?? []) byId.set(u.id, u);
  } catch {
    // Fall through to per-id fetching below.
  }

  // Fallback: fetch anything missing in parallel, with a concurrency limit.
  const missing = neededIds.filter((id) => !byId.has(id));
  if (missing.length > 0) {
    const fetched = await mapWithConcurrency(missing, FETCH_CONCURRENCY, fetchDummyUserById);
    missing.forEach((id, i) => byId.set(id, fetched[i]));
  }
  return byId;
}

async function getDummyUsers() {
  const now = Date.now();
  if (usersCache.byId && now < usersCache.expiresAt) return usersCache.byId;
  if (!usersCache.promise) {
    usersCache.promise = loadDummyUsers()
      .then((byId) => {
        usersCache = { byId, expiresAt: Date.now() + CACHE_TTL_MS, promise: null };
        return byId;
      })
      .catch((e) => {
        usersCache.promise = null;
        throw e;
      });
  }
  // Serve stale data while refreshing, if we have any.
  return usersCache.byId ?? usersCache.promise;
}

function toApiUser(u, n) {
  return enrichUserSlow({
    id: String(n),
    firstName: u.firstName ?? "User",
    lastName: u.lastName ?? String(n),
    email: (u.email ?? `user.${n}@example.com`).toString().toLowerCase(),
    city: u.address?.city ?? "Unknown",
    createdAt: new Date(Date.now() - n * 60_000).toISOString(),
    score: (n * 17) % 100,
  });
}

app.get("/api/health", (req, res) => {
  res.json({ ok: true });
});

app.get("/api/users", async (req, res) => {
  const startedAt = performance.now();
  const cached = usersCache.byId !== null && Date.now() < usersCache.expiresAt;

  let byId;
  try {
    byId = await getDummyUsers();
  } catch (e) {
    return res.status(502).json({
      error: "Failed to fetch remote dataset",
      hint: "Need internet access to reach DummyJSON. You can change DUMMY_BASE_URL or lower USER_TARGET.",
      details: e?.message ?? String(e),
      partialCount: 0,
    });
  }

  const items = new Array(USER_TARGET);
  for (let i = 1; i <= USER_TARGET; i++) {
    items[i - 1] = toApiUser(byId.get(((i - 1) % DUMMY_MAX_ID) + 1), i);
  }

  const ms = performance.now() - startedAt;
  res.json({
    total: items.length,
    items,
    debug: { fetchedSequentially: false, cached, ms },
  });
});

app.get("/api/users/:id", async (req, res) => {
  const n = Number.parseInt(req.params.id, 10);
  if (!Number.isFinite(n) || n <= 0)
    return res.status(400).json({ error: "Invalid id" });

  const id = ((n - 1) % DUMMY_MAX_ID) + 1;
  try {
    const byId = await getDummyUsers().catch(() => null);
    const u = byId?.get(id) ?? (await fetchDummyUserById(id));
    res.json(toApiUser(u, n));
  } catch (e) {
    res.status(502).json({
      error: "Failed to fetch remote user",
      details: e?.message ?? String(e),
    });
  }
});

app.use("/", express.static(path.join(__dirname, "public")));

const PORT = process.env.PORT ? Number(process.env.PORT) : 3001;
app.listen(PORT, () => {
  console.log(`Exercice 1 (perf) running on http://localhost:${PORT}`);
  console.log(
    `DummyJSON base: ${DUMMY_BASE_URL} | USER_TARGET=${USER_TARGET} | DUMMY_MAX_ID=${DUMMY_MAX_ID}`
  );
  // Warm the cache so the first visitor doesn't pay for the upstream fetch.
  getDummyUsers().catch((e) =>
    console.warn(`Cache warm-up failed: ${e?.message ?? e}`)
  );
});
