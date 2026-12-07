import { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, ActivityIndicator, Text } from 'react-native';
import { WebView } from 'react-native-webview';
import * as Haptics from 'expo-haptics';
import type { SessionSummary } from '@detecteur/score';
import { theme } from '@/lib/theme';
import Constants from 'expo-constants';

interface WebViewMessage {
  type: 'score' | 'alert' | 'alert-end' | 'session-summary';
  score?: number;
  summary?: SessionSummary;
}

interface Props {
  onSummary: (summary: SessionSummary) => void;
  vibrationEnabled: boolean;
}

export function WebViewDetector({ onSummary, vibrationEnabled }: Props) {
  const webViewRef = useRef<WebView>(null);
  const [loading, setLoading] = useState(true);
  const [score, setScore] = useState<number | null>(null);

  const webAppUrl = Constants.expoConfig?.extra?.webAppUrl || 'https://detecteur-concentration.vercel.app';

  const injectedJavaScript = `
    (function() {
      if (!window.ReactNativeWebView) return;

      const originalPostMessage = window.postMessage;
      window.postMessage = function(data, ...args) {
        if (typeof data === 'object' && data.type) {
          window.ReactNativeWebView.postMessage(JSON.stringify(data));
        } else {
          originalPostMessage.call(window, data, ...args);
        }
      };

      const observer = new MutationObserver(() => {
        const scoreEl = document.querySelector('[data-score]');
        if (scoreEl) {
          const score = parseInt(scoreEl.getAttribute('data-score') || '0', 10);
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'score', score }));
        }
      });

      observer.observe(document.body, { childList: true, subtree: true, attributes: true });
    })();
  `;

  const handleMessage = (event: { nativeEvent: { data: string } }) => {
    try {
      const message: WebViewMessage = JSON.parse(event.nativeEvent.data);

      switch (message.type) {
        case 'score':
          if (typeof message.score === 'number') {
            setScore(message.score);
          }
          break;
        
        case 'alert':
          if (vibrationEnabled) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          }
          break;
        
        case 'alert-end':
          break;
        
        case 'session-summary':
          if (message.summary) {
            onSummary(message.summary);
          }
          break;
      }
    } catch (error) {
      console.error('Failed to parse WebView message:', error);
    }
  };

  return (
    <View style={styles.container}>
      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={theme.colors.accent} />
          <Text style={styles.loadingText}>Chargement de la caméra…</Text>
        </View>
      )}
      
      <WebView
        ref={webViewRef as any}
        source={{ uri: webAppUrl }}
        style={styles.webView}
        onMessage={handleMessage as any}
        onLoadEnd={() => setLoading(false)}
        injectedJavaScript={injectedJavaScript}
        mediaPlaybackRequiresUserAction={false}
        allowsInlineMediaPlayback={true}
        javaScriptEnabled={true}
        domStorageEnabled={true}
      />

      {!loading && score !== null && (
        <View style={styles.scoreOverlay}>
          <View style={styles.scoreCard}>
            <Text style={styles.scoreValue}>{score}</Text>
            <Text style={styles.scoreLabel}>Score</Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  webView: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: theme.colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.md,
    zIndex: 1,
  },
  loadingText: {
    fontSize: theme.typography.small,
    color: theme.colors.muted,
  },
  scoreOverlay: {
    position: 'absolute',
    top: 60,
    left: theme.spacing.md,
  },
  scoreCard: {
    backgroundColor: theme.colors.surface,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.line,
    alignItems: 'center',
  },
  scoreValue: {
    fontSize: 24,
    fontWeight: '700',
    color: theme.colors.fg,
  },
  scoreLabel: {
    fontSize: theme.typography.tiny,
    color: theme.colors.muted,
    marginTop: 2,
  },
});
