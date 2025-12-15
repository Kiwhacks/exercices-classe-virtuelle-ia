const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

function setStatus(msg) {
  $("#status").textContent = msg;
}

function clearErrors() {
  $$("[data-err]").forEach((el) => (el.textContent = ""));
}

function setFieldErrors(errors) {
  for (const [field, msg] of Object.entries(errors ?? {})) {
    const el = document.querySelector(`[data-err="${field}"]`);
    if (el) el.textContent = msg;
  }
}

function getFormData(form) {
  const fd = new FormData(form);
  return {
    email: fd.get("email"),
    password: fd.get("password"),
    passwordConfirm: fd.get("passwordConfirm"),
    age: fd.get("age"),
    postalCode: fd.get("postalCode"),
    acceptTerms: fd.get("acceptTerms") === "on",
  };
}

async function refreshUsers() {
  const res = await fetch("/api/users");
  const json = await res.json();
  $("#users").textContent = JSON.stringify(json, null, 2);
}

$("#refresh").addEventListener("click", refreshUsers);

$("#form").addEventListener("submit", async (e) => {
  e.preventDefault();
  setStatus("Envoi…");
  clearErrors();

  const data = getFormData(e.target);

  const res = await fetch("/api/register", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(data),
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    setStatus(`Erreur (${res.status})`);
    if (payload.errors) setFieldErrors(payload.errors);
    return;
  }

  setStatus("Compte créé.");
  e.target.reset();
  await refreshUsers();
});

refreshUsers();
