const $ = (sel) => document.querySelector(sel);

function pretty(obj) {
  return JSON.stringify(obj, null, 2);
}

async function api(url) {
  const t0 = performance.now();
  const res = await fetch(url);
  const json = await res.json().catch(() => ({}));
  const ms = performance.now() - t0;
  $("#timing").textContent = `${res.status} • ${(ms).toFixed(1)}ms • ${url}`;
  if (!res.ok) throw Object.assign(new Error("Request failed"), { status: res.status, json });
  return json;
}

function renderList(payload) {
  const root = $("#results");
  root.innerHTML = "";

  const header = document.createElement("div");
  header.className = "muted";
  header.textContent = `Total: ${payload.total} (sans pagination)`;
  const frag = document.createDocumentFragment();
  frag.appendChild(header);

  for (const u of payload.items) {
    const item = document.createElement("div");
    item.className = "item";

    const left = document.createElement("div");
    left.innerHTML = `<strong>${u.firstName} ${u.lastName}</strong><div class="sub">${u.email} • ${u.city} • score ${u.score}</div>`;

    const btn = document.createElement("button");
    btn.textContent = "Voir";
    btn.addEventListener("click", async () => {
      const detail = await api(`/api/users/${u.id}`);
      $("#detail").textContent = pretty(detail);
    });

    item.appendChild(left);
    item.appendChild(btn);
    frag.appendChild(item);
  }
  root.appendChild(frag);
}

$("#load").addEventListener("click", async () => {
  $("#detail").textContent = "{\n  \"loading\": true\n}";
  try {
    const payload = await api(`/api/users`);
    renderList(payload);
    $("#detail").textContent = pretty(payload.debug ?? { ok: true });
  } catch (err) {
    $("#detail").textContent = pretty({ error: err.message, status: err.status, payload: err.json });
  }
});

$("#clear").addEventListener("click", async () => {
  $("#results").innerHTML = "";
  $("#detail").textContent = "{}";
  $("#timing").textContent = "—";
});

// no auto-load (too slow)


