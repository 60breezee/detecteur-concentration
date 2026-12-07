# Application mobile Concentration

Application React Native + Expo pour iOS et Android.

## Architecture

L'application utilise **expo-router** pour la navigation avec 4 onglets :

1. **Accueil** : présentation et démarrage rapide
2. **Session** : détection en temps réel via WebView
3. **Historique** : sessions enregistrées (AsyncStorage)
4. **Réglages** : vibration, son, envoi API

## Détection via WebView

La détection utilise **react-native-webview** qui charge l'URL de production (`https://detecteur-concentration.vercel.app`). Le code web détecte `window.ReactNativeWebView` et envoie des événements via `postMessage` :

### Messages WebView → Native

```typescript
// Score mis à jour (toutes les 100 ms pendant une session)
{ type: "score", score: number }

// Alerte de distraction
{ type: "alert", alert: true }

// Résumé de session (à la fin)
{ type: "session-summary", summary: SessionSummary }
```

### Configuration

L'URL de production est définie dans `app.json` :

```json
{
  "extra": {
    "webAppUrl": "https://detecteur-concentration.vercel.app"
  }
}
```

Pour tester en local, modifier cette URL temporairement.

## Développement

### Installation

```bash
pnpm install
```

### Lancer Expo Go

```bash
pnpm --filter mobile start
```

Puis scanner le QR code avec l'application **Expo Go** (disponible sur App Store / Play Store).

Pour accéder depuis un autre réseau :

```bash
pnpm --filter mobile start --tunnel
```

### Build pour TestFlight / Play Store

L'application est configurée avec `eas.json` pour **EAS Build**.

```bash
# iOS (TestFlight)
eas build --platform ios --profile preview

# Android (Internal testing)
eas build --platform android --profile preview

# Production
eas build --platform all --profile production
```

**Bundle ID** : `com.florentalipoe.focus`

## Permissions

- **iOS** : `NSCameraUsageDescription` dans `app.json` → `ios.infoPlist`
- **Android** : `android.permission.CAMERA` dans `app.json` → `android.permissions`

Ces permissions sont nécessaires pour que la WebView accède à la caméra.

## Stack technique

- **Expo SDK 58** (React Native 0.88)
- **expo-router** pour la navigation
- **react-native-webview** pour la détection
- **expo-haptics** pour les vibrations
- **expo-symbols** pour les icônes SF Symbols
- **@react-native-async-storage/async-storage** pour l'historique
- **@detecteur/score** (workspace) pour les types TypeScript partagés
