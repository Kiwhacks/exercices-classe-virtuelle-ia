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

async function fetchDummyUserById(id) {
  const res = await fetch(`${DUMMY_BASE_URL}/users/${id}`);
  if (!res.ok) throw new Error(`DummyJSON HTTP ${res.status}`);
  return await res.json();
}

app.get("/api/health", (req, res) => {
  res.json({ ok: true });
});

app.get("/api/users", async (req, res) => {
  const startedAt = performance.now();
  const items = [];

  try {
    for (let i = 1; i <= USER_TARGET; i++) {
      const id = ((i - 1) % DUMMY_MAX_ID) + 1;
      // INTENTIONAL: sequential await (N+1 network)
      // eslint-disable-next-line no-await-in-loop
      const u = await fetchDummyUserById(id);

      const mapped = {
        id: String(i),
        firstName: u.firstName ?? "User",
        lastName: u.lastName ?? String(i),
        email: (u.email ?? `user.${i}@example.com`).toString().toLowerCase(),
        city: u.address?.city ?? "Unknown",
        createdAt: new Date(Date.now() - i * 60_000).toISOString(),
        score: (i * 17) % 100,
      };

      items.push(enrichUserSlow(mapped));
    }
  } catch (e) {
    return res.status(502).json({
      error: "Failed to fetch remote dataset",
      hint: "Need internet access to reach DummyJSON. You can change DUMMY_BASE_URL or lower USER_TARGET.",
      details: e?.message ?? String(e),
      partialCount: items.length,
    });
  }

  const ms = performance.now() - startedAt;
  res.json({
    total: items.length,
    items,
    debug: { fetchedSequentially: true, ms },
  });
});

app.get("/api/users/:id", async (req, res) => {
  const n = Number.parseInt(req.params.id, 10);
  if (!Number.isFinite(n) || n <= 0)
    return res.status(400).json({ error: "Invalid id" });

  const id = ((n - 1) % DUMMY_MAX_ID) + 1;
  const u = await fetchDummyUserById(id);
  const mapped = {
    id: String(n),
    firstName: u.firstName ?? "User",
    lastName: u.lastName ?? String(n),
    email: (u.email ?? `user.${n}@example.com`).toString().toLowerCase(),
    city: u.address?.city ?? "Unknown",
    createdAt: new Date(Date.now() - n * 60_000).toISOString(),
    score: (n * 17) % 100,
  };
  res.json(enrichUserSlow(mapped));
});

app.use("/", express.static(path.join(__dirname, "public")));

const PORT = process.env.PORT ? Number(process.env.PORT) : 3001;
app.listen(PORT, () => {
  console.log(`Exercice 1 (perf) running on http://localhost:${PORT}`);
  console.log(
    `DummyJSON base: ${DUMMY_BASE_URL} | USER_TARGET=${USER_TARGET} | DUMMY_MAX_ID=${DUMMY_MAX_ID}`
  );
});
