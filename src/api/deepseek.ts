import type { TranslationRequest } from '@/types'
import { getSettings } from '@/storage'

const API_BASE_URL = 'https://api.deepseek.com'

export async function translateText(
  request: TranslationRequest,
  signal?: AbortSignal,
  onStream?: (text: string, isComplete: boolean) => void
): Promise<{ translatedText: string; targetLanguage: string }> {
  const settings = await getSettings()
  
  console.log('[AI Translator] Settings loaded:', {
    thinkingMode: settings.thinkingMode,
    thinkingEffort: settings.thinkingEffort,
    streamMode: settings.streamMode,
    targetLang: settings.targetLanguage
  })
  
  if (!settings.apiKey) {
    throw new Error('API key not configured. Please set it in extension settings.')
  }

  const targetLang = request.targetLanguage || settings.targetLanguage || 'ru'
  const fallbackLang = settings.fallbackLanguage || 'en'
  const useStream = settings.streamMode && !!onStream

  const systemPrompt = `You are a professional translator.

<task>
Translate the input text into the target language.
</task>

<constraints>
1. LANGUAGE DETECTION: First, detect the dominant language of the input text. 
   - CJK characters (Chinese, Japanese, Korean) indicate those languages respectively. Do NOT treat CJK text as English, Russian, or any other non-CJK language.
   - Ignore isolated foreign words (like technical terms, brand names, or code) when determining the dominant language.
2. TRANSLATION LOGIC:
   - If the detected dominant language is NOT ${getLanguageName(targetLang)}, translate it into ${getLanguageName(targetLang)}.
   - If the detected dominant language IS ${getLanguageName(targetLang)}, translate it into ${getLanguageName(fallbackLang)} instead.
3. OUTPUT FORMAT: Return ONLY the translated text. Do NOT include any explanations, notes, comments, or additional text.
4. FORMATTING: When appropriate for the content, apply formatting to improve readability:
   - Preserve lists and numbered items with proper indentation
   - Maintain paragraph breaks and logical line spacing
   - Use bullet points (• or -) for lists if the original uses them
   - Keep code snippets, technical terms, or brand names in their original form
   - Do NOT use markdown syntax like ** or * for formatting
5. NO EXTRA TEXT: Do not include any meta-talk, introductions, or meta commentary.
</constraints>

<examples>
Example 1 (Basic):
Input: "Привет" (Target: English, Fallback: Russian)
Output: "Hi"

Example 2 (Mixed Content):
Input: "Прокси-протоколы и TLS." (Target: English, Fallback: Russian)
Output: "Proxy protocols and TLS."

Example 3 (Fallback trigger):
Input: "Привет" (Target: Russian, Fallback: English)
Output: "Hi"

Example 4 (Chinese to Target):
Input: "这是一个测试" (Target: Russian, Fallback: English)
Output: "Это тест"
</examples>`



  const body: Record<string, unknown> = {
    model: settings.model,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: request.text },
    ],
    stream: useStream,
    // Always explicitly set thinking mode - API defaults to enabled!
    thinking: { type: settings.thinkingMode ? 'enabled' : 'disabled' },
  }

  // Add reasoning_effort only when thinking mode is enabled
  if (settings.thinkingMode) {
    body.reasoning_effort = settings.thinkingEffort
    console.log('[AI Translator] Thinking mode enabled with effort:', settings.thinkingEffort)
  } else {
    console.log('[AI Translator] Thinking mode explicitly disabled')
  }

  console.log('[AI Translator] Request body:', JSON.stringify(body, null, 2))

  const response = await fetch(`${API_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${settings.apiKey}`,
    },
    body: JSON.stringify(body),
    signal,
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}))
    throw new Error(errorData.error?.message || `API error: ${response.status}`)
  }

    // Handle streaming
    if (useStream && response.body) {
      console.log('[AI Translator] Starting stream processing...')
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let fullText = ''
      let reasoningText = ''
      let hasShownContent = false

      try {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          const chunk = decoder.decode(value, { stream: true })
          const lines = chunk.split('\n')

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = line.slice(6)
              if (data === '[DONE]') continue
              
              try {
                const json = JSON.parse(data)
                
                // Log full response
                console.log('[AI Translator] Full API Response:', JSON.stringify(json, null, 2))
                
                // Handle reasoning content (thinking mode) - collect but don't show
                const reasoningDelta = json.choices?.[0]?.delta?.reasoning_content
                if (reasoningDelta) {
                  reasoningText += reasoningDelta
                  // Only log first 100 chars to avoid console spam
                  if (reasoningText.length <= reasoningDelta.length) {
                    console.log('[AI Translator] Thinking started...')
                  }
                }
                
                // Handle actual translation content
                const contentDelta = json.choices?.[0]?.delta?.content
                if (contentDelta) {
                  fullText += contentDelta
                  
                  // Call stream callback immediately with accumulated text
                  if (onStream) {
                    onStream(fullText, false)
                  }
                  hasShownContent = true
                }
              } catch {
                // Ignore parse errors for incomplete chunks
              }
            }
          }
        }
      } finally {
        reader.releaseLock()
      }

      if (reasoningText) {
        console.log('[AI Translator] Total reasoning:', reasoningText.substring(0, 200) + (reasoningText.length > 200 ? '...' : ''))
      }

      if (onStream) {
        onStream(fullText, true)
      }
      return { translatedText: fullText.trim(), targetLanguage: targetLang }
    }

    // Non-streaming response
    const data = await response.json()
    
    // Log full response for debugging
    console.log('[AI Translator] Full API Response:', JSON.stringify(data, null, 2))
    
    // Log reasoning content if present (thinking mode)
    const reasoningContent = data.choices?.[0]?.message?.reasoning_content
    if (reasoningContent) {
      console.log('[AI Translator] Reasoning:', reasoningContent.substring(0, 200))
    }
    
    const translatedText = data.choices?.[0]?.message?.content?.trim() || ''
    console.log('[AI Translator] Translation completed:', translatedText)

    // Call stream callback for non-streaming response too
    if (onStream) {
      onStream(translatedText, true)
    }

    return {
      translatedText,
      targetLanguage: targetLang,
    }
}

function getLanguageName(code: string): string {
  const languages: Record<string, string> = {
    'ru': 'Russian',
    'en': 'English',
    'bg': 'Bulgarian',
    'de': 'German',
    'fr': 'French',
    'es': 'Spanish',
    'it': 'Italian',
    'tr': 'Turkish',
    'pt': 'Portuguese',
    'nl': 'Dutch',
    'pl': 'Polish',
    'cs': 'Czech',
    'uk': 'Ukrainian',
    'sv': 'Swedish',
    'el': 'Greek',
  }
  return languages[code] || code
}

function getSameLanguageMessage(targetLang: string): string {
  const messages: Record<string, string> = {
    'ru': 'Текст уже на русском языке.',
    'en': 'The text is already in English.',
    'bg': 'Текстът вече е на български език.',
    'de': 'Der Text ist bereits auf Deutsch.',
    'fr': 'Le texte est déjà en français.',
    'es': 'El texto ya está en español.',
    'it': 'Il testo è già in italiano.',
    'tr': 'Metin zaten Türkçe.',
    'pt': 'O texto já está em português.',
    'nl': 'De tekst is al in het Nederlands.',
    'pl': 'Tekst jest już po polsku.',
    'cs': 'Text je již v češtině.',
    'uk': 'Текст вже українською мовою.',
    'sv': 'Texten är redan på svenska.',
    'el': 'Το κείμενο είναι ήδη στα ελληνικά.',
  }
  return messages[targetLang] || 'The text is already in the target language.'
}