import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SessionSummary } from '@detecteur/score';

const SESSIONS_KEY = '@concentration_sessions';

export interface StoredSession extends SessionSummary {
  id: string;
  timestamp: number;
}

export async function getSessions(): Promise<StoredSession[]> {
  try {
    const json = await AsyncStorage.getItem(SESSIONS_KEY);
    if (!json) return [];
    const sessions: StoredSession[] = JSON.parse(json);
    return sessions.sort((a, b) => b.timestamp - a.timestamp);
  } catch {
    return [];
  }
}

export async function addSession(summary: SessionSummary): Promise<StoredSession> {
  const session: StoredSession = {
    ...summary,
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
    timestamp: Date.now(),
  };
  const sessions = await getSessions();
  sessions.unshift(session);
  const limited = sessions.slice(0, 100);
  await AsyncStorage.setItem(SESSIONS_KEY, JSON.stringify(limited));
  return session;
}

export async function clearSessions(): Promise<void> {
  await AsyncStorage.removeItem(SESSIONS_KEY);
}
