# Exercice 1 — API REST (Performance)

Objectif : on te fournit une API REST **fonctionnelle**, mais **volontairement lente**. Ton job est d’identifier les goulots et d’améliorer les temps de réponse **sans changer le comportement fonctionnel**.

## Démarrer

```bash
npm install
npm start
```

Puis ouvre `http://localhost:3001`.

## Dataset

Cette version utilise **DummyJSON** et est volontairement lente : l’API récupère **100 utilisateurs** via DummyJSON un à un.

Variables utiles :

```bash
USER_TARGET=100 npm start
```

```bash
DUMMY_BASE_URL="https://dummyjson.com" npm start
```

## Ce que l’app fait

- Un petit front (vanilla JS) qui appelle l’API.
- Une API Express avec une liste “naïve” qui fait du **N+1 réseau**.

## Endpoints

- `GET /api/health`
- `GET /api/users` (récupère 100 users)
- `GET /api/users/:id`

## Problèmes de performance **intentionnels**

Exemples (pas exhaustif) :

- “N+1 réseau” : 100 appels HTTP séquentiels au lieu d’un appel (ou d’un batch) / parallélisation contrôlée.
- Pas de cache serveur (refait tout à chaque requête).
- Pas de pagination (charge réseau + rendu DOM côté front).
- Travail CPU inutile par user (normalisation coûteuse).

## Ta mission (suggestions)

- Corriger :
  - **éviter le N+1 réseau** (batch / une route backend qui récupère en 1 fois / parallélisation avec limite),
  - **cache** (memoization, cache en mémoire, invalidation simple),
  - **pagination** (limiter la charge et le rendu),
  - réduire allocations/tri inutiles,
  - éviter les opérations synchrones coûteuses dans la route.
- Vérifier que l’API renvoie les mêmes résultats qu’avant.

## Contraintes

- Garder l’API REST (mêmes routes).
- Pas besoin d’ajouter une DB.
