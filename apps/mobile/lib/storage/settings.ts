import AsyncStorage from '@react-native-async-storage/async-storage';

const SETTINGS_KEY = '@concentration_settings';

export interface Settings {
  vibrationEnabled: boolean;
  soundEnabled: boolean;
  sendToApi: boolean;
}

const defaultSettings: Settings = {
  vibrationEnabled: true,
  soundEnabled: false,
  sendToApi: true,
};

export async function getSettings(): Promise<Settings> {
  try {
    const json = await AsyncStorage.getItem(SETTINGS_KEY);
    if (!json) return defaultSettings;
    return { ...defaultSettings, ...JSON.parse(json) };
  } catch {
    return defaultSettings;
  }
}

export async function saveSettings(settings: Settings): Promise<void> {
  await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
