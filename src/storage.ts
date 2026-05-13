import type { Settings } from '@/types'
import { DEFAULT_SETTINGS } from '@/types'
import { getUserLang } from '@/locales'

const STORAGE_KEY = 'ai-translator-settings'

export async function getSettings(): Promise<Settings> {
  const result = await chrome.storage.sync.get(STORAGE_KEY)
  const settings = { ...DEFAULT_SETTINGS, ...result[STORAGE_KEY] }
  
  // Auto-detect interface language on first run
  if (!settings.interfaceLang) {
    settings.interfaceLang = getUserLang()
  }
  
  return settings
}

export async function saveSettings(settings: Settings): Promise<void> {
  await chrome.storage.sync.set({ [STORAGE_KEY]: settings })
}