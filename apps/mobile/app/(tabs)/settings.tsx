import { View, Text, StyleSheet, Switch, ScrollView } from 'react-native';
import { useState, useEffect } from 'react';
import { SymbolView } from 'expo-symbols';
import { getSettings, saveSettings, type Settings } from '@/lib/storage/settings';
import { theme } from '@/lib/theme';

export default function SettingsScreen() {
  const [settings, setSettings] = useState<Settings>({
    vibrationEnabled: true,
    soundEnabled: false,
    sendToApi: true,
  });

  useEffect(() => {
    getSettings().then(setSettings);
  }, []);

  const updateSetting = async <K extends keyof Settings>(key: K, value: Settings[K]) => {
    const updated = { ...settings, [key]: value };
    setSettings(updated);
    await saveSettings(updated);
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Réglages</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Alertes</Text>
        <SettingRow
          icon="iphone.radiowaves.left.and.right"
          title="Vibration"
          description="Vibre lors d'une alerte de distraction"
          value={settings.vibrationEnabled}
          onValueChange={(v) => updateSetting('vibrationEnabled', v)}
        />
        <SettingRow
          icon="speaker.wave.2"
          title="Son"
          description="Émet un son lors d'une alerte"
          value={settings.soundEnabled}
          onValueChange={(v) => updateSetting('soundEnabled', v)}
          disabled
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Données</Text>
        <SettingRow
          icon="arrow.up.doc"
          title="Envoyer à l'API"
          description="Envoie les résumés de session au serveur"
          value={settings.sendToApi}
          onValueChange={(v) => updateSetting('sendToApi', v)}
        />
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          L'analyse se fait entièrement sur votre appareil. Seul un bilan chiffré (sans aucune
          image) est transmis si l'option ci-dessus est activée.
        </Text>
      </View>
    </ScrollView>
  );
}

interface SettingRowProps {
  icon: string;
  title: string;
  description: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
}

function SettingRow({ icon, title, description, value, onValueChange, disabled }: SettingRowProps) {
  return (
    <View style={[styles.row, disabled && styles.rowDisabled]}>
      <SymbolView name={icon as any} size={24} tintColor={(disabled ? theme.colors.faint : theme.colors.accent) as any} />
      <View style={styles.rowText}>
        <Text style={[styles.rowTitle, disabled && styles.rowTitleDisabled]}>{title}</Text>
        <Text style={styles.rowDescription}>{description}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: theme.colors.line, true: theme.colors.accent }}
        thumbColor={theme.colors.fg}
        disabled={disabled}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  header: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: 60,
    paddingBottom: theme.spacing.md,
  },
  title: {
    fontSize: theme.typography.h1,
    fontWeight: '300',
    color: theme.colors.fg,
    letterSpacing: -0.5,
  },
  section: {
    marginTop: theme.spacing.lg,
    paddingHorizontal: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  sectionTitle: {
    fontSize: theme.typography.small,
    fontWeight: '600',
    color: theme.colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: theme.spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.line,
    padding: theme.spacing.md,
  },
  rowDisabled: {
    opacity: 0.5,
  },
  rowText: {
    flex: 1,
    gap: 4,
  },
  rowTitle: {
    fontSize: theme.typography.small,
    fontWeight: '600',
    color: theme.colors.fg,
  },
  rowTitleDisabled: {
    color: theme.colors.muted,
  },
  rowDescription: {
    fontSize: theme.typography.tiny,
    color: theme.colors.muted,
    lineHeight: 16,
  },
  footer: {
    marginTop: theme.spacing.xl,
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl,
  },
  footerText: {
    fontSize: theme.typography.tiny,
    color: theme.colors.faint,
    lineHeight: 18,
    textAlign: 'center',
  },
});
