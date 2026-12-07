import { View, Text, StyleSheet, FlatList, Pressable, Alert } from 'react-native';
import { useState, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { getSessions, clearSessions, type StoredSession } from '@/lib/storage/sessions';
import { theme } from '@/lib/theme';

export default function HistoryScreen() {
  const [sessions, setSessions] = useState<StoredSession[]>([]);

  const loadSessions = async () => {
    const data = await getSessions();
    setSessions(data);
  };

  useFocusEffect(
    useCallback(() => {
      loadSessions();
    }, [])
  );

  const handleClear = () => {
    Alert.alert(
      'Effacer l\'historique',
      'Voulez-vous vraiment supprimer toutes les sessions ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Effacer',
          style: 'destructive',
          onPress: async () => {
            await clearSessions();
            loadSessions();
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Historique</Text>
        {sessions.length > 0 && (
          <Pressable onPress={handleClear}>
            <Text style={styles.clearButton}>Effacer</Text>
          </Pressable>
        )}
      </View>

      {sessions.length === 0 ? (
        <View style={styles.empty}>
          <SymbolView name="chart.bar" size={48} tintColor={theme.colors.faint as any} />
          <Text style={styles.emptyText}>Aucune session enregistrée</Text>
          <Text style={styles.emptyHint}>Vos sessions apparaîtront ici</Text>
        </View>
      ) : (
        <FlatList
          data={sessions}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <SessionCard session={item} />}
          contentContainerStyle={styles.list}
        />
      )}
    </View>
  );
}

function SessionCard({ session }: { session: StoredSession }) {
  const date = new Date(session.timestamp);
  const dateStr = date.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const timeStr = date.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const duration = Math.round(session.durationSec);
  const minutes = Math.floor(duration / 60);
  const seconds = duration % 60;
  const durationStr = minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardDate}>{dateStr}</Text>
        <Text style={styles.cardTime}>{timeStr}</Text>
      </View>

      <View style={styles.cardStats}>
        <Stat
          icon="chart.line.uptrend.xyaxis"
          label="Score max"
          value={Math.round(session.maxScore).toString()}
        />
        <Stat icon="clock" label="Points" value={durationStr} />
        <Stat
          icon="exclamationmark.triangle"
          label="Bâillements"
          value={session.yawnCount.toString()}
        />
      </View>
    </View>
  );
}

function Stat({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <SymbolView name={icon as any} size={16} tintColor={theme.colors.muted as any} />
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  clearButton: {
    fontSize: theme.typography.small,
    color: theme.colors.alert,
    fontWeight: '500',
  },
  list: {
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.xl,
    gap: theme.spacing.md,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    paddingBottom: 80,
  },
  emptyText: {
    fontSize: theme.typography.body,
    color: theme.colors.muted,
    marginTop: theme.spacing.sm,
  },
  emptyHint: {
    fontSize: theme.typography.small,
    color: theme.colors.faint,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.line,
    padding: theme.spacing.md,
    gap: theme.spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardDate: {
    fontSize: theme.typography.small,
    fontWeight: '600',
    color: theme.colors.fg,
  },
  cardTime: {
    fontSize: theme.typography.small,
    color: theme.colors.muted,
  },
  cardStats: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  stat: {
    flex: 1,
    gap: 4,
  },
  statLabel: {
    fontSize: theme.typography.tiny,
    color: theme.colors.muted,
  },
  statValue: {
    fontSize: theme.typography.small,
    fontWeight: '600',
    color: theme.colors.fg,
  },
});
