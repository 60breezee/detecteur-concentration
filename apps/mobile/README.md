# Application mobile (Expo) — à venir (étape 4)

Ce dossier accueillera l'application **React Native + Expo** du détecteur.

Prévu :

- `npx create-expo-app@latest apps/mobile --template default` puis ajout au workspace pnpm.
- Caméra : `react-native-vision-camera` + détection du visage sur le téléphone
  (MediaPipe Face Landmarker ou ML Kit via un *frame processor*).
- Score : réutilisation directe de `@detecteur/score` (même code que le web).
- Envoi des résumés de session à la même API Python (`/api/sessions`).
- Comptes et historique via Supabase (même base que le web).
- Publication sur l'App Store et le Play Store avec **EAS Build / EAS Submit**.

Le package n'est volontairement pas encore initialisé pour garder l'installation
et le déploiement Vercel légers.
