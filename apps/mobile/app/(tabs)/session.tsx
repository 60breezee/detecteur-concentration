import { View, StyleSheet } from 'react-native';
import { useState, useEffect } from 'react';
import { useRouter } from 'expo-router';
import type { SessionSummary } from '@detecteur/score';
import { WebViewDetector } from '@/components/WebViewDetector';
import { addSession } from '@/lib/storage/sessions';
import { getSettings } from '@/lib/storage/settings';
import { theme } from '@/lib/theme';

export default function SessionScreen() {
  const router = useRouter();
  const [vibrationEnabled, setVibrationEnabled] = useState(true);

  useEffect(() => {
    getSettings().then(settings => setVibrationEnabled(settings.vibrationEnabled));
  }, []);

  const handleSummary = async (summary: SessionSummary) => {
    await addSession(summary);
    const settings = await getSettings();
    
    if (settings.sendToApi) {
      try {
        const response = await fetch('https://detecteur-concentration.vercel.app/api/sessions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(summary),
        });
        if (!response.ok) {
          console.error('Failed to send session to API');
        }
      } catch (error) {
        console.error('API error:', error);
      }
    }

    router.push('/history');
  };

  return (
    <View style={styles.container}>
      <WebViewDetector onSummary={handleSummary} vibrationEnabled={vibrationEnabled} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
});
