export interface Settings {
  apiKey: string
  targetLanguage: string
  fallbackLanguage: string
  interfaceLang: string
  thinkingMode: boolean
  thinkingEffort: 'high' | 'max'
  streamMode: boolean
  model: string
}

export interface TranslationRequest {
  text: string
  targetLanguage: string
}

export interface TranslationResponse {
  translatedText: string
  targetLanguage: string
}

export const LANGUAGES = [
  { code: 'ru', name: 'Русский', flag: '🇷🇺' },
  { code: 'en', name: 'English', flag: '🇬🇧' },
  { code: 'bg', name: 'Български', flag: '🇧🇬' },
  { code: 'de', name: 'Deutsch', flag: '🇩🇪' },
  { code: 'fr', name: 'Français', flag: '🇫🇷' },
  { code: 'es', name: 'Español', flag: '🇪🇸' },
  { code: 'it', name: 'Italiano', flag: '🇮🇹' },
  { code: 'tr', name: 'Türkçe', flag: '🇹🇷' },
  { code: 'pt', name: 'Português', flag: '🇵🇹' },
  { code: 'nl', name: 'Nederlands', flag: '🇳🇱' },
  { code: 'pl', name: 'Polski', flag: '🇵🇱' },
  { code: 'cs', name: 'Čeština', flag: '🇨🇿' },
  { code: 'uk', name: 'Українська', flag: '🇺🇦' },
  { code: 'sv', name: 'Svenska', flag: '🇸🇪' },
  { code: 'el', name: 'Ελληνικά', flag: '🇬🇷' },
] as const

export const DEFAULT_SETTINGS: Settings = {
  apiKey: '',
  targetLanguage: 'ru',
  fallbackLanguage: 'en',
  interfaceLang: '',
  thinkingMode: false,
  thinkingEffort: 'high',
  streamMode: true,
  model: 'deepseek-v4-flash',
}