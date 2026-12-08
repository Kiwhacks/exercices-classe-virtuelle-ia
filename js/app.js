let places = 4;
const form = document.querySelector("#inscription");
const champ = document.querySelector("#prenom");
const info = document.querySelector("#info");
const bouton = form.querySelector("button");

form.addEventListener("submit", (e) => {
  e.preventDefault();
  if (places === 0) return;

  const nom = champ.value.trim();
  if (nom === "") {
    info.textContent = "Veuillez saisir un prénom.";
    return;
  }

  places = places - 1;
  info.textContent = "Place réservée pour " + nom;
  bouton.disabled = true;
});
