import { getSettings, saveSettings } from '@/storage'
import type { Settings } from '@/types'
import { t, type LangCode } from '@/locales'

const form = document.getElementById('settings-form') as HTMLFormElement
const apiKeyInput = document.getElementById('api-key') as HTMLInputElement
const targetLangSelect = document.getElementById('target-language') as HTMLSelectElement
const fallbackLangSelect = document.getElementById('fallback-language') as HTMLSelectElement
const interfaceLangSelect = document.getElementById('interface-language') as HTMLSelectElement
const modelSelect = document.getElementById('model') as HTMLSelectElement
const thinkingModeCheckbox = document.getElementById('thinking-mode') as HTMLInputElement
const thinkingEffortGroup = document.querySelector('.thinking-effort-group') as HTMLElement
const thinkingEffortSelect = document.getElementById('thinking-effort') as HTMLSelectElement
const streamModeCheckbox = document.getElementById('stream-mode') as HTMLInputElement
const saveStatus = document.getElementById('save-status') as HTMLSpanElement

// Apply translations to all elements with data-i18n attribute
function applyTranslations(lang: LangCode) {
  document.querySelectorAll('[data-i18n]').forEach((el: Element) => {
    const key = el.getAttribute('data-i18n')!
    const translation = t(key as any, lang)

    if (el.tagName === 'INPUT') {
      ;(el as HTMLInputElement).placeholder = translation
    } else if (el.tagName === 'TITLE') {
      document.title = translation
    } else {
      // For elements with mixed content (like help-text with links), only update text nodes
      const hasChildren = el.children.length > 0
      if (hasChildren && el.querySelector('a, span, strong, em')) {
        // Update only direct text nodes or specific spans
        const textNodes = Array.from(el.childNodes).filter(
          (node: any) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim()
        )
        if (textNodes.length === 1 && textNodes[0]) {
          (textNodes[0] as any).textContent = ' ' + translation + ' '
        }
      } else {
        el.textContent = translation
      }
    }
  })
}

// Toggle thinking effort visibility
thinkingModeCheckbox.addEventListener('change', () => {
  thinkingEffortGroup.style.display = thinkingModeCheckbox.checked ? 'block' : 'none'
})

// Update UI when interface language changes
interfaceLangSelect.addEventListener('change', () => {
  applyTranslations(interfaceLangSelect.value as LangCode)
})

// Load settings on page load
async function loadSettings() {
  try {
    const settings = await getSettings()
    apiKeyInput.value = settings.apiKey
    targetLangSelect.value = settings.targetLanguage
    fallbackLangSelect.value = settings.fallbackLanguage
    interfaceLangSelect.value = settings.interfaceLang
    modelSelect.value = settings.model
    thinkingModeCheckbox.checked = settings.thinkingMode
    thinkingEffortSelect.value = settings.thinkingEffort
    streamModeCheckbox.checked = settings.streamMode
    thinkingEffortGroup.style.display = settings.thinkingMode ? 'block' : 'none'

    // Apply translations with loaded interface language
    applyTranslations(settings.interfaceLang as LangCode)
  } catch (error) {
    console.error('Failed to load settings:', error)
    showStatus(t('saveError'), 'error')
  }
}

// Save settings on form submit
form.addEventListener('submit', async (e: Event) => {
  e.preventDefault()

  const settings: Settings = {
    apiKey: apiKeyInput.value.trim(),
    targetLanguage: targetLangSelect.value,
    fallbackLanguage: fallbackLangSelect.value,
    interfaceLang: interfaceLangSelect.value,
    thinkingMode: thinkingModeCheckbox.checked,
    thinkingEffort: thinkingEffortSelect.value as 'high' | 'max',
    streamMode: streamModeCheckbox.checked,
    model: modelSelect.value,
  }

  try {
    await saveSettings(settings)
    showStatus(t('saveSuccess', settings.interfaceLang as LangCode), 'success')
  } catch (error) {
    console.error('Failed to save settings:', error)
    showStatus(t('saveError', settings.interfaceLang as LangCode), 'error')
  }
})

function showStatus(message: string, type: 'success' | 'error') {
  saveStatus.textContent = message
  saveStatus.className = `save-status ${type}`

  setTimeout(() => {
    saveStatus.textContent = ''
    saveStatus.className = 'save-status'
  }, 3000)
}

// Initialize
loadSettings()
