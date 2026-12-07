import { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { WebView } from 'react-native-webview';
import type { WebView as WebViewType } from 'react-native-webview';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface SessionMessage {
  type: 'score' | 'alert' | 'summary';
  data: any;
}

export default function DetectorScreen() {
  const router = useRouter();
  const webViewRef = useRef<WebViewType>(null);
  const [score, setScore] = useState(0);
  const [isAlert, setIsAlert] = useState(false);
  const lastAlertRef = useRef(false);

  const handleMessage = async (event: any) => {
    try {
      const message: SessionMessage = JSON.parse(event.nativeEvent.data);

      switch (message.type) {
        case 'score':
          setScore(message.data.score);
          break;

        case 'alert':
          setIsAlert(message.data.alert);
          if (message.data.alert && !lastAlertRef.current) {
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          }
          lastAlertRef.current = message.data.alert;
          break;

        case 'summary':
          await saveSession(message.data);
          Alert.alert(
            'Session terminée',
            `Score moyen : ${message.data.average_score}/100\nAlertes : ${message.data.alert_count}`,
            [
              {
                text: 'OK',
                onPress: () => router.back(),
              },
            ]
          );
          break;
      }
    } catch (error) {
      console.error('Message parsing error:', error);
    }
  };

  const saveSession = async (summary: any) => {
    try {
      const sessionsJson = await AsyncStorage.getItem('sessions');
      const sessions = sessionsJson ? JSON.parse(sessionsJson) : [];
      
      sessions.push({
        ...summary,
        id: `session_${Date.now()}`,
        createdAt: new Date().toISOString(),
      });

      await AsyncStorage.setItem('sessions', JSON.stringify(sessions));

      try {
        await fetch('https://detecteur-concentration.vercel.app/api/sessions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(summary),
        });
      } catch (err) {
        console.warn('Failed to sync session to API:', err);
      }
    } catch (error) {
      console.error('Failed to save session:', error);
    }
  };

  const injectedJavaScript = `
    (function() {
      const originalPostMessage = window.postMessage;
      window.addEventListener('concentration-update', (event) => {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'score',
          data: { score: event.detail.score }
        }));
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'alert',
          data: { alert: event.detail.alert }
        }));
      });
      
      window.addEventListener('session-end', (event) => {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'summary',
          data: event.detail
        }));
      });
    })();
    true;
  `;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.scoreBar}>
        <Text style={[styles.scoreText, isAlert && styles.alertText]}>
          {score}
        </Text>
        <Text style={styles.scoreLabel}>Score</Text>
      </View>

      {/* @ts-expect-error - WebView types incompatibility with Expo */}
      <WebView
        ref={webViewRef}
        source={{ uri: 'https://detecteur-concentration.vercel.app' }}
        style={styles.webview}
        onMessage={handleMessage}
        injectedJavaScript={injectedJavaScript}
        mediaPlaybackRequiresUserAction={false}
        mediaCapturePermissionGrantType="grant"
        allowsInlineMediaPlayback={true}
        javaScriptEnabled={true}
        domStorageEnabled={true}
      />

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.stopButton}
          onPress={() => {
            Alert.alert(
              'Terminer la session',
              'Voulez-vous vraiment terminer cette session ?',
              [
                { text: 'Annuler', style: 'cancel' },
                { text: 'Terminer', style: 'destructive', onPress: () => router.back() },
              ]
            );
          }}
        >
          <Text style={styles.stopButtonText}>Terminer</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  scoreBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    backgroundColor: '#000',
    gap: 12,
  },
  scoreText: {
    fontSize: 32,
    fontWeight: '700',
    color: '#fff',
  },
  alertText: {
    color: '#ff3b30',
  },
  scoreLabel: {
    fontSize: 15,
    color: '#999',
    fontWeight: '500',
  },
  webview: {
    flex: 1,
  },
  footer: {
    padding: 16,
    backgroundColor: '#000',
  },
  stopButton: {
    backgroundColor: '#1c1c1e',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
  },
  stopButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
});
