import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { theme } from '@/lib/theme';

export default function HomeScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Concentration</Text>
        <Text style={styles.subtitle}>
          Mesurez votre concentration en direct avec la caméra.
        </Text>
        <Text style={styles.description}>
          L'analyse se fait sur votre appareil : aucune image n'est envoyée. Seul un bilan chiffré
          est enregistré à la fin de la session.
        </Text>

        <View style={styles.features}>
          <Feature
            icon="eye.fill"
            title="Analyse en temps réel"
            description="Votre score est calculé en continu"
          />
          <Feature
            icon="lock.fill"
            title="Confidentialité totale"
            description="Les images restent sur votre appareil"
          />
          <Feature
            icon="chart.line.uptrend.xyaxis"
            title="Historique détaillé"
            description="Consultez vos sessions passées"
          />
        </View>

        <Pressable
          style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
          onPress={() => router.push('/session')}
        >
          <Text style={styles.buttonText}>Commencer une session</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Feature({
  icon,
  title,
  description,
}: {
  icon: string;
  title: string;
  description: string;
}) {
  return (
    <View style={styles.feature}>
      <SymbolView name={icon as any} size={24} tintColor={theme.colors.accent} />
      <View style={styles.featureText}>
        <Text style={styles.featureTitle}>{title}</Text>
        <Text style={styles.featureDescription}>{description}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  content: {
    flex: 1,
    paddingHorizontal: theme.spacing.lg,
    paddingTop: 60,
    paddingBottom: theme.spacing.xl,
  },
  title: {
    fontSize: 42,
    fontWeight: '300',
    color: theme.colors.fg,
    marginBottom: theme.spacing.md,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: theme.typography.body,
    color: theme.colors.fg,
    marginBottom: theme.spacing.md,
    lineHeight: 24,
  },
  description: {
    fontSize: theme.typography.small,
    color: theme.colors.muted,
    lineHeight: 20,
    marginBottom: theme.spacing.xl,
  },
  features: {
    gap: theme.spacing.lg,
    marginBottom: theme.spacing.xl,
  },
  feature: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    alignItems: 'flex-start',
  },
  featureText: {
    flex: 1,
  },
  featureTitle: {
    fontSize: theme.typography.small,
    fontWeight: '600',
    color: theme.colors.fg,
    marginBottom: 4,
  },
  featureDescription: {
    fontSize: theme.typography.small,
    color: theme.colors.muted,
    lineHeight: 18,
  },
  button: {
    backgroundColor: theme.colors.fg,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    borderRadius: theme.borderRadius.full,
    alignItems: 'center',
    marginTop: 'auto',
  },
  buttonPressed: {
    opacity: 0.9,
  },
  buttonText: {
    fontSize: theme.typography.small,
    fontWeight: '600',
    color: theme.colors.bg,
  },
});
