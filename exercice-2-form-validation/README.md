# Exercice 2 — Validation de formulaire (Robustesse)

Objectif : un formulaire “inscription” fonctionne, mais la validation est inexistante. Tu dois le rendre robuste : règles claires, messages d’erreurs utiles, et validation **côté serveur** (la seule fiable).

## Démarrer

```bash
npm install
npm start
```

Puis ouvre `http://localhost:3002`.

## Fonctionnel

- Formulaire : email, mot de passe, confirmation, âge, code postal, conditions générales.
- API : `POST /api/register` + `GET /api/users`

## Problèmes **intentionnels**

- Pas de validation front.
- Le serveur accepte des champs invalides (ou manquants).
- Pas de messages d’erreur.
- Pas de normalisation (trim, lowercasing email, etc.).

## Ta mission (suggestions)

- Côté client :
  - valider au fil de l’eau (UX),
  - afficher des erreurs par champ,
  - empêcher l’envoi si invalide.
- Côté serveur :
  - valider **toutes** les entrées,
  - renvoyer des erreurs structurées (ex: `{ fieldErrors: { email: "...", ... } }`),
  - normaliser (trim, lowercasing),
  - refuser les champs inattendus (optionnel),
  - bonus : contrainte “email unique”.

Tu peux utiliser une librairie dédiée à cela comme `zod`.

## Contraintes

- Garder le même endpoint `POST /api/register`.
- Pas besoin de base de données : stockage en mémoire suffit.
