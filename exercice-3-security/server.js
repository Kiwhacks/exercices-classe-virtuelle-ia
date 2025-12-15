import alasql from "alasql";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "256kb" }));

// --------- In-memory data (no native deps) ----------
// We keep this app runnable on modern Node without sqlite native bindings.
// SQLi is still demonstrated on /api/search via dynamic SQL built from user input.

const users = [
  { id: 1, email: "alice@example.com", password: "alice123" },
  { id: 2, email: "bob@example.com", password: "bob123" },
];

const documents = [
  {
    id: 1,
    ownerUserId: 1,
    title: "Notes perso",
    body: "Ne pas partager: TODO, secrets, etc.",
  },
  { id: 2, ownerUserId: 1, title: "Roadmap", body: "Plan Q1: ..." },
  {
    id: 3,
    ownerUserId: 2,
    title: "Rapport",
    body: "Rapport confidentiel pour Bob.",
  },
];

let nextCommentId = 3;
const comments = [
  {
    id: 1,
    documentId: 1,
    authorUserId: 1,
    content: "Bienvenue 👋",
    createdAt: new Date().toISOString(),
  },
  // Stored XSS payload example (intentional)
  {
    id: 2,
    documentId: 1,
    authorUserId: 2,
    content: "<img src=x onerror=\"alert('XSS')\">",
    createdAt: new Date().toISOString(),
  },
];

function getUserIdFromReq(req) {
  // INTENTIONAL: simplistic “auth” (not secure, but enough for exercises)
  const raw = req.header("x-user-id");
  const id = Number.parseInt(raw ?? "", 10);
  return Number.isFinite(id) ? id : null;
}

function requireAuth(req, res, next) {
  const userId = getUserIdFromReq(req);
  if (!userId)
    return res.status(401).json({ error: "Unauthorized (missing x-user-id)" });
  req.userId = userId;
  next();
}

app.get("/api/health", (req, res) => res.json({ ok: true }));

app.post("/api/login", async (req, res) => {
  const { email, password } = req.body ?? {};
  if (!email || !password)
    return res.status(400).json({ error: "Missing email/password" });

  const row = users.find((u) => u.email === email && u.password === password);
  if (!row) return res.status(401).json({ error: "Invalid credentials" });

  res.json({ userId: row.id, email: row.email });
});

app.get("/api/me", requireAuth, async (req, res) => {
  const me = users.find((u) => u.id === req.userId);
  res.json({ me });
});

app.get("/api/documents", requireAuth, async (req, res) => {
  const items = documents
    .filter((d) => d.ownerUserId === req.userId)
    .slice()
    .sort((a, b) => b.id - a.id)
    .map((d) => ({ id: d.id, title: d.title }));
  res.json({ items });
});

app.get("/api/documents/:id", requireAuth, async (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isFinite(id))
    return res.status(400).json({ error: "Invalid id" });

  const doc = documents.find((d) => d.id === id);
  if (!doc) return res.status(404).json({ error: "Not found" });
  res.json({ doc });
});

app.get("/api/search", requireAuth, async (req, res) => {
  const q = (req.query.q ?? "").toString();

  const sql = `SELECT id, title FROM ? WHERE title LIKE '${q}' OR body LIKE '${q}'`;
  let rows = [];
  try {
    rows = alasql(sql, [documents]);
  } catch (e) {
    return res
      .status(400)
      .json({ error: "SQL error", sql, details: e?.message ?? String(e) });
  }
  res.json(rows);
});

app.get("/api/documents/:id/comments", requireAuth, async (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isFinite(id))
    return res.status(400).json({ error: "Invalid id" });

  const items = comments
    .filter((c) => c.documentId === id)
    .slice()
    .sort((a, b) => b.id - a.id)
    .map((c) => ({
      id: c.id,
      content: c.content,
      createdAt: c.createdAt,
      authorEmail:
        users.find((u) => u.id === c.authorUserId)?.email ?? "unknown",
    }));
  res.json({ items });
});

app.post("/api/documents/:id/comments", requireAuth, async (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isFinite(id))
    return res.status(400).json({ error: "Invalid id" });

  const content = (req.body?.content ?? "").toString();
  if (!content) return res.status(400).json({ error: "Missing content" });

  comments.push({
    id: nextCommentId++,
    documentId: id,
    authorUserId: req.userId,
    content,
    createdAt: new Date().toISOString(),
  });
  res.status(201).json({ ok: true });
});

app.use("/", express.static(path.join(__dirname, "public")));

const PORT = process.env.PORT ? Number(process.env.PORT) : 3003;
app.listen(PORT, () => {
  console.log(`Exercice 3 (security) running on http://localhost:${PORT}`);
});
