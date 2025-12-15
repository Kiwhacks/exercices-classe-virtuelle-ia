const $ = (sel) => document.querySelector(sel);

let userId = localStorage.getItem("userId");
let selectedDocId = null;

function headers() {
  return userId ? { "x-user-id": userId } : {};
}

function setAuthPill() {
  $("#auth").textContent = userId ? `Connecté (userId=${userId})` : "Non connecté";
}

async function api(url, opts = {}) {
  const res = await fetch(url, {
    ...opts,
    headers: {
      ...headers(),
      ...(opts.headers ?? {})
    }
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(json?.error || "Request failed"), { status: res.status, json });
  return json;
}

async function refreshDocs() {
  $("#docs").innerHTML = "";
  if (!userId) return;

  const { items } = await api("/api/documents");
  for (const d of items) {
    const row = document.createElement("div");
    row.className = "doc";

    const left = document.createElement("div");
    left.innerHTML = `<strong>#${d.id}</strong> <span class="muted">${d.title}</span>`;

    const btn = document.createElement("button");
    btn.textContent = "Ouvrir";
    btn.addEventListener("click", () => openDoc(d.id));

    row.appendChild(left);
    row.appendChild(btn);
    $("#docs").appendChild(row);
  }
}

async function openDoc(id) {
  selectedDocId = id;
  const { doc } = await api(`/api/documents/${id}`);
  $("#docOut").textContent = JSON.stringify(doc, null, 2);
  await refreshComments();
}

async function refreshComments() {
  $("#comments").innerHTML = "";
  if (!userId || !selectedDocId) return;
  const { items } = await api(`/api/documents/${selectedDocId}/comments`);

  for (const c of items) {
    const box = document.createElement("div");
    box.className = "comment";

    const meta = document.createElement("div");
    meta.className = "meta";
    meta.textContent = `${c.authorEmail} • ${c.createdAt}`;

    const content = document.createElement("div");
    // XSS INTENTIONAL: innerHTML with untrusted content
    content.innerHTML = c.content;

    box.appendChild(meta);
    box.appendChild(content);
    $("#comments").appendChild(box);
  }
}

$("#loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const email = fd.get("email");
  const password = fd.get("password");

  try {
    const res = await api("/api/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password })
    });
    userId = String(res.userId);
    localStorage.setItem("userId", userId);
    setAuthPill();
    await refreshDocs();
  } catch (err) {
    alert(`Login failed (${err.status ?? "?"})`);
  }
});

$("#logout").addEventListener("click", () => {
  userId = null;
  selectedDocId = null;
  localStorage.removeItem("userId");
  setAuthPill();
  $("#docs").innerHTML = "";
  $("#docOut").textContent = "{}";
  $("#comments").innerHTML = "";
});

$("#search").addEventListener("click", async () => {
  const q = encodeURIComponent($("#q").value);
  try {
    const res = await api(`/api/search?q=${q}`);
    $("#searchOut").textContent = JSON.stringify(res, null, 2);
  } catch (err) {
    $("#searchOut").textContent = JSON.stringify({ error: err.message, status: err.status, details: err.json }, null, 2);
  }
});

$("#commentForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!selectedDocId) return alert("Ouvre d’abord un document.");
  const content = $("#comment").value;
  $("#comment").value = "";
  try {
    await api(`/api/documents/${selectedDocId}/comments`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ content })
    });
    await refreshComments();
  } catch (err) {
    alert(`Comment failed (${err.status ?? "?"})`);
  }
});

setAuthPill();
refreshDocs().catch(() => {});


