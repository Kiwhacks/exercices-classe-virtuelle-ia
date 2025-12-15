import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "256kb" }));

// In-memory "DB"
const users = [];

app.get("/api/health", (req, res) => res.json({ ok: true }));

app.get("/api/users", (req, res) => {
  res.json({ items: users });
});

app.post("/api/register", (req, res) => {
  const { email, password, passwordConfirm, age, postalCode } = req.body ?? {};

  const user = {
    id: String(users.length + 1),
    email,
    password,
    age: age ?? null,
    postalCode: postalCode ?? null,
    createdAt: new Date().toISOString(),
  };
  users.push(user);
  res.status(201).json({ user });
});

app.use("/", express.static(path.join(__dirname, "public")));

const PORT = process.env.PORT ? Number(process.env.PORT) : 3002;
app.listen(PORT, () => {
  console.log(
    `Exercice 2 (form validation) running on http://localhost:${PORT}`
  );
});
