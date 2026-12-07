# Détecteur de concentration

Mesure la concentration en temps réel à partir de la webcam (puis du téléphone),
avec un score de **0 à 100** calculé à partir des points du visage.

> 🔒 **Vie privée** : la détection tourne **sur l'appareil** (navigateur / téléphone).
> Aucune image n'est envoyée au serveur, seulement un résumé chiffré de la session.

## Architecture

```
detecteur-concentration/
├── apps/
│   ├── web/          Next.js (App Router, TypeScript, Tailwind, Motion) + MediaPipe dans le navigateur
│   └── mobile/       Application Expo (React Native) — à venir (étape 4)
├── packages/
│   └── score/        Calcul du score partagé web + mobile (TypeScript, testé avec Vitest)
├── api/              API Python FastAPI (fonctions Python sur Vercel)
├── vercel.json       Vercel Services : web (Next.js) + api (FastAPI) dans un seul projet
├── turbo.json        Turborepo
└── pnpm-workspace.yaml
```

```
 Webcam ──► MediaPipe Face Landmarker (navigateur, 478 points)
               │
               ▼
        @detecteur/score  ──►  score lissé 0-100, signaux, alertes
               │
        (fin de session)
               ▼
   POST /api/sessions  ──►  FastAPI (Vercel)  ──►  [étape 2] Supabase
```

### Signaux mesurés (`packages/score`)

| Signal | Méthode | Utilisation |
| --- | --- | --- |
| Yeux fermés / fatigue | **EAR** (Eye Aspect Ratio) | yeux fermés > 1 s, yeux mi-clos |
| Clignements | transitions EAR (fermeture < 400 ms) | rythme / minute sur 60 s |
| Bâillements | **MAR** (Mouth Aspect Ratio) > 0,6 pendant > 1,2 s | bâillement en cours + récents |
| Tête tournée | **yaw / pitch** (matrice de transformation MediaPipe, ou estimation géométrique) | regard hors écran |
| Direction du regard | position de l'**iris** dans l'œil | regard décalé |
| Absence | aucun visage détecté | absence > 0,8 s |

Le score part de 100 et retire des points pondérés par signal (voir `packages/score/src/config.ts`),
puis il est **lissé** (moyenne exponentielle, ~1,5 s). Une **alerte** se déclenche si une distraction
dure plus de 3 s. À l'arrêt, un **résumé de session** (score moyen, temps concentré, clignements,
bâillements, distractions, chronologie…) est envoyé à l'API Python.

### Déploiement Vercel

Un seul projet Vercel avec **Vercel Services** (bêta) :

- `/api/*` → service **api** (FastAPI, `api/main.py`)
- tout le reste → service **web** (Next.js, `apps/web`)

Routes de l'API :

- `GET /api/health` — état du service
- `POST /api/sessions` — valide un résumé de session (Pydantic) et renvoie un retour ; pas encore de base de données
- `GET /api/docs` — documentation interactive (Swagger)

## Démarrer en local

Prérequis : Node 20+, pnpm 10, Python 3.12+.

```bash
pnpm install
pnpm test            # tests du score (Vitest)
pnpm build           # build Next.js

# API Python
cd api
python -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
pytest
uvicorn main:app --reload --port 8000

# Web (autre terminal) — /api est redirigé vers le port 8000 en dev
pnpm --filter web dev
```

Ouvrez http://localhost:3000, cliquez sur **Démarrer la caméra** et autorisez l'accès.

## Prochaines étapes

1. ✅ **Étape 1 — Prototype** : monorepo, score partagé + tests, page web en direct, API Python minimale, déploiement Vercel.
2. **Étape 2 — API + Supabase** : tables `profiles` / `sessions`, authentification Supabase,
   enregistrement des résumés depuis FastAPI (`supabase-py` ou SQLAlchemy + Postgres), sécurité RLS.
3. **Étape 3 — Tableau de bord web** : historique des sessions, graphiques (Recharts),
   tendances par jour / heure, réglages des alertes (son, notification), mode Pomodoro.
4. **Étape 4 — Application mobile Expo** : `react-native-vision-camera` + détection du visage
   sur le téléphone, réutilisation de `@detecteur/score`, même API et même compte Supabase.
5. **Étape 5 — Score par machine learning** : enregistrer des caractéristiques par fenêtre
   (EAR, MAR, yaw, pitch, regard, clignements…) avec un retour utilisateur, entraîner un modèle
   **scikit-learn** côté Python (régression logistique / gradient boosting), personnaliser le score par utilisateur.
6. **Étape 6 — Publication** : build et soumission sur l'App Store / Play Store avec **EAS Build / EAS Submit**,
   domaine personnalisé pour le web.
