# Exercice 3 — Sécurité (SQLi + IDOR + XSS)

Objectif : cette app est volontairement vulnérable. Tu dois corriger **3 failles** classiques :

1. **Injection SQL**
2. **IDOR** (Insecure Direct Object Reference : objet accessible par id sans contrôle)
3. **XSS** (Cross-Site Scripting)

## Démarrer

```bash
npm install
npm start
```

Puis ouvre `http://localhost:3003`.

## Comptes de démo

- `alice@example.com` / `alice123`
- `bob@example.com` / `bob123`

## API (utile pour debug)

- `POST /api/login` `{ email, password }` -> renvoie un `userId` (token simpliste)
- `GET /api/me` (header `x-user-id`)
- `GET /api/documents` (liste des docs de l’utilisateur)
- `GET /api/documents/:id`
- `GET /api/search?q=`
- `GET /api/documents/:id/comments`
- `POST /api/documents/:id/comments` `{ content }`

## Où sont les failles (intentionnel)

- **SQLi** : recherche `/api/search?q=...` construit une requête SQL via concaténation (moteur SQL en pur JS, pas de dépendance native).
- **IDOR** : lecture d’un document par `:id` sans vérifier que le doc appartient à l’utilisateur.
- **XSS** : commentaires affichés avec `innerHTML` côté front (et pas filtrés côté back).

## Ta mission (suggestions)

- SQLi :
  - passer en requêtes paramétrées (placeholders),
  - valider / limiter les champs recherchés.
- IDOR :
  - imposer un contrôle d’accès : un user ne peut lire que ses docs,
  - attention aux erreurs : 404 vs 403.
- XSS :
  - côté front : ne jamais injecter du HTML non fiable (`innerHTML`),
  - côté back : encoder/sanitizer selon besoin, stocker brut mais échapper à l’affichage.

## Contraintes

- Garde une app simple, mais **sécurisée**.
- Pas besoin d’ajouter une auth complète : l’objectif est de traiter les failles.
