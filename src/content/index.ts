import { translateText } from '@/api/deepseek'
import { getSettings } from '@/storage'
import { LANGUAGES } from '@/types'
import { t } from '@/locales'

// Create Shadow DOM host
let shadowHost: HTMLElement | null = null
let shadowRoot: ShadowRoot | null = null
let translateButton: HTMLElement | null = null
let popup: HTMLElement | null = null
let isDragging = false
let dragOffset = { x: 0, y: 0 }
let currentSelection = ''
let isButtonClicked = false
let isTranslating = false
let lastSelectionRect: DOMRect | null = null
let currentAbortController: AbortController | null = null

// CSS styles for Shadow DOM
const SHADOW_STYLES = `
  .ai-translator-button {
    position: fixed;
    z-index: 2147483646;
    background: #fff;
    border: 1px solid #ddd;
    border-radius: 50%;
    width: 36px;
    height: 36px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    box-shadow: 0 2px 8px rgba(0,0,0,0.15);
    transition: all 0.2s ease;
    color: #333;
    user-select: none;
    -webkit-user-select: none;
  }

  .ai-translator-button:hover {
    background: #f5f5f5;
    transform: scale(1.1);
    box-shadow: 0 4px 12px rgba(0,0,0,0.2);
  }

  .ai-translator-popup {
    position: fixed;
    z-index: 2147483647;
    background: rgba(30, 30, 30, 0.9);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 12px;
    box-shadow: 0 8px 32px rgba(0,0,0,0.3);
    width: 500px;
    max-width: calc(100vw - 20px);
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    font-size: 14px;
    color: #e0e0e0;
    display: flex;
    flex-direction: column;
  }

  .ai-translator-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 16px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    gap: 12px;
    cursor: grab;
    user-select: none;
    -webkit-user-select: none;
  }

  .ai-translator-header:active {
    cursor: grabbing;
  }

  .ai-translator-title {
    font-weight: 600;
    font-size: 15px;
    color: #fff;
    flex-shrink: 0;
    user-select: none;
    -webkit-user-select: none;
  }

  .ai-translator-header-right {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .ai-translator-copy-btn {
    display: none;
    align-items: center;
    gap: 6px;
    height: 28px;
    padding: 0 10px;
    border: 1px solid rgba(255, 255, 255, 0.2);
    border-radius: 6px;
    background: rgba(255, 255, 255, 0.1);
    color: rgba(255, 255, 255, 0.7);
    font-size: 13px;
    cursor: pointer;
    transition: all 0.2s;
    white-space: nowrap;
    user-select: none;
    -webkit-user-select: none;
  }

  .ai-translator-copy-btn.visible {
    display: inline-flex;
  }

  .ai-translator-copy-btn:hover {
    background: rgba(255, 255, 255, 0.15);
    border-color: rgba(255, 255, 255, 0.3);
    color: #fff;
  }

  .ai-translator-copy-btn.copied {
    color: #4ade80;
    border-color: #4ade80;
    background: rgba(74, 222, 128, 0.15);
  }

  .ai-translator-copy-btn .copy-text {
    font-size: 13px;
  }

  .ai-translator-select-wrapper {
    position: relative;
    display: inline-flex;
    align-items: center;
    height: 28px;
    user-select: none;
    -webkit-user-select: none;
  }

  .ai-translator-select-icon {
    position: absolute;
    left: 8px;
    width: 14px;
    height: 14px;
    color: rgba(255, 255, 255, 0.7);
    pointer-events: none;
    z-index: 1;
  }

  .ai-translator-target-lang {
    height: 28px;
    padding: 0 26px 0 26px;
    border: 1px solid rgba(255, 255, 255, 0.2);
    border-radius: 6px;
    background: rgba(255, 255, 255, 0.1);
    color: #e0e0e0;
    font-size: 13px;
    cursor: pointer;
    outline: none;
    appearance: none;
    -webkit-appearance: none;
    user-select: none;
    -webkit-user-select: none;
  }

  .ai-translator-target-lang:focus {
    border-color: rgba(255, 255, 255, 0.4);
  }

  .ai-translator-select-arrow {
    position: absolute;
    right: 6px;
    width: 14px;
    height: 14px;
    color: rgba(255, 255, 255, 0.7);
    pointer-events: none;
    z-index: 1;
  }

  .ai-translator-settings-btn {
    background: none;
    border: none;
    cursor: pointer;
    padding: 4px;
    border-radius: 6px;
    color: rgba(255, 255, 255, 0.6);
    transition: all 0.2s;
    display: flex;
    align-items: center;
    justify-content: center;
    user-select: none;
    -webkit-user-select: none;
  }

  .ai-translator-settings-btn:hover {
    background: rgba(255, 255, 255, 0.1);
    color: #fff;
  }

  .ai-translator-content {
    padding: 16px;
    min-height: 60px;
    max-height: 400px;
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: thin;
    scrollbar-color: rgba(255, 255, 255, 0.2) transparent;
  }

  .ai-translator-content::-webkit-scrollbar {
    width: 4px;
  }

  .ai-translator-content::-webkit-scrollbar-track {
    background: transparent;
  }

  .ai-translator-content::-webkit-scrollbar-thumb {
    background: rgba(255, 255, 255, 0.2);
    border-radius: 2px;
  }

  .ai-translator-content::-webkit-scrollbar-thumb:hover {
    background: rgba(255, 255, 255, 0.3);
  }

  .ai-translator-loading {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
    color: rgba(255, 255, 255, 0.5);
    font-style: italic;
    user-select: text;
    -webkit-user-select: text;
  }

  .ai-translator-result {
    line-height: 1.6;
    white-space: pre-wrap;
    word-wrap: break-word;
    color: #e0e0e0;
    user-select: text;
    -webkit-user-select: text;
  }
`

function initShadowDOM() {
  if (shadowHost) return

  shadowHost = document.createElement('div')
  shadowHost.id = 'ai-translator-host'
  shadowHost.style.cssText = 'position: fixed; top: 0; left: 0; width: 0; height: 0; z-index: 2147483647;'
  document.body.appendChild(shadowHost)

  shadowRoot = shadowHost.attachShadow({ mode: 'open' })

  const style = document.createElement('style')
  style.textContent = SHADOW_STYLES
  shadowRoot.appendChild(style)
}

// Handle text selection via mouse
document.addEventListener('mouseup', handleMouseUp)

// Handle text selection via keyboard
document.addEventListener('keyup', (e) => {
  if (e.key === 'Shift' || e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    void handleSelection()
  }
})

// Close popup when clicking outside - but not during translation
document.addEventListener('mousedown', (e) => {
  if (isTranslating) return
  
  // Check if click target is inside popup or button using composedPath
  // This works correctly with Shadow DOM
  const path = e.composedPath()
  const isInsidePopup = popup && path.includes(popup)
  const isInsideButton = translateButton && path.includes(translateButton)
  
  if (popup && shadowRoot && !isInsidePopup && !isInsideButton) {
    closePopup()
  }
})

async function handleMouseUp(e: MouseEvent) {
  if (isButtonClicked) {
    isButtonClicked = false
    return
  }

  const selection = window.getSelection()
  const text = selection?.toString().trim() || ''

  if (text && text !== currentSelection) {
    currentSelection = text
    if (selection?.rangeCount > 0) {
      lastSelectionRect = selection.getRangeAt(0).getBoundingClientRect()
    }
    await showTranslateButton(e.clientX, e.clientY)
  } else if (!text) {
    currentSelection = ''
    lastSelectionRect = null
    hideTranslateButton()
  }
}

async function handleSelection() {
  if (isButtonClicked) {
    isButtonClicked = false
    return
  }

  const selection = window.getSelection()
  const text = selection?.toString().trim() || ''

  if (text && text !== currentSelection) {
    currentSelection = text
    if (selection?.rangeCount > 0) {
      lastSelectionRect = selection.getRangeAt(0).getBoundingClientRect()
      const rect = lastSelectionRect
      await showTranslateButton(rect.right, rect.bottom)
    }
  } else if (!text) {
    currentSelection = ''
    lastSelectionRect = null
    hideTranslateButton()
  }
}

async function showTranslateButton(x: number, y: number) {
  initShadowDOM()
  hideTranslateButton()

  const settings = await getSettings()
  const interfaceLang = settings.interfaceLang

  translateButton = document.createElement('div')
  translateButton.className = 'ai-translator-button'
  translateButton.innerHTML = `
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M5 8l6 6"/>
      <path d="M4 14l6-6 2-3"/>
      <path d="M2 5h12"/>
      <path d="M7 2h1"/>
      <path d="M22 22l-5-10-5 10"/>
      <path d="M14 18h6"/>
    </svg>
  `
  translateButton.title = t('translateButtonTitle', interfaceLang)

  translateButton.style.left = `${x + 5}px`
  translateButton.style.top = `${y - 40}px`

  translateButton.addEventListener('mousedown', (e) => {
    e.preventDefault()
    e.stopPropagation()
  })

  translateButton.addEventListener('click', async (e) => {
    e.stopPropagation()
    e.preventDefault()
    isButtonClicked = true
    
    try {
      await showPopup(e.clientX, e.clientY)
    } catch (error) {
      console.error('Error showing popup:', error)
    }
  })

  shadowRoot!.appendChild(translateButton)
}

function hideTranslateButton() {
  if (translateButton && shadowRoot) {
    translateButton.remove()
    translateButton = null
  }
}

async function showPopup(clickX: number, clickY: number) {
  if (!currentSelection) return

  initShadowDOM()
  closePopup()
  hideTranslateButton()

  const settings = await getSettings()
  const currentTargetLang = settings.targetLanguage
  const interfaceLang = settings.interfaceLang

  popup = document.createElement('div')
  popup.className = 'ai-translator-popup'

  popup.innerHTML = `
    <div class="ai-translator-header">
      <span class="ai-translator-title">AI Translator</span>
      <div class="ai-translator-header-right">
        <button class="ai-translator-copy-btn" title="${t('copyButtonTitle', interfaceLang)}">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
          </svg>
          <span class="copy-text">${t('copyButton', interfaceLang)}</span>
        </button>
        <div class="ai-translator-select-wrapper">
          <svg class="ai-translator-select-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M5 8l6 6"/>
            <path d="M4 14l6-6 2-3"/>
            <path d="M2 5h12"/>
            <path d="M7 2h1"/>
            <path d="M22 22l-5-10-5 10"/>
            <path d="M14 18h6"/>
          </svg>
          <select class="ai-translator-target-lang">
            ${LANGUAGES.map(lang => `<option value="${lang.code}" ${lang.code === currentTargetLang ? 'selected' : ''}>${lang.name}</option>`).join('')}
          </select>
          <svg class="ai-translator-select-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="m7 15 5 5 5-5"/>
            <path d="m7 9 5-5 5 5"/>
          </svg>
        </div>
        <button class="ai-translator-settings-btn" title="${t('settingsButtonTitle', interfaceLang)}">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="3"/>
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 5 15.4a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 20.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
          </svg>
        </button>
      </div>
    </div>
    <div class="ai-translator-content">
      <div class="ai-translator-loading">${t('translatingText', interfaceLang)}</div>
      <div class="ai-translator-result" style="display: none;"></div>
    </div>
  `

  popup.style.left = `${clickX}px`
  popup.style.top = `${clickY + 20}px`

  shadowRoot!.appendChild(popup)

  // Stop mouse events from bubbling outside popup (preserves page text selection)
  popup.addEventListener('mousedown', (e) => e.stopPropagation())
  popup.addEventListener('click', (e) => e.stopPropagation())

  // Block page scroll when scrolling inside popup
  const contentEl = popup.querySelector('.ai-translator-content') as HTMLElement
  if (contentEl) {
    contentEl.addEventListener('wheel', (e) => {
      const isScrollingUp = e.deltaY < 0
      const isScrollingDown = e.deltaY > 0
      const isAtTop = contentEl.scrollTop === 0
      const isAtBottom = contentEl.scrollTop + contentEl.clientHeight >= contentEl.scrollHeight

      if ((isScrollingDown && !isAtBottom) || (isScrollingUp && !isAtTop)) {
        e.stopPropagation()
      }
    }, { passive: true })
  }

  ensurePopupInViewport()

  const header = popup.querySelector('.ai-translator-header') as HTMLElement
  const copyBtn = popup.querySelector('.ai-translator-copy-btn') as HTMLElement
  const settingsBtn = popup.querySelector('.ai-translator-settings-btn') as HTMLElement
  const targetLangSelect = popup.querySelector('.ai-translator-select-wrapper select') as HTMLSelectElement

  header.addEventListener('mousedown', (e) => {
    // Don't start drag if clicking on buttons or select
    if ((e.target as HTMLElement).closest('.ai-translator-copy-btn, .ai-translator-select-wrapper, .ai-translator-settings-btn')) {
      return
    }
    startDrag(e)
  })

  copyBtn.addEventListener('click', (e) => {
    e.stopPropagation()
    const resultEl = popup!.querySelector('.ai-translator-result') as HTMLElement
    if (resultEl && resultEl.textContent) {
      navigator.clipboard.writeText(resultEl.textContent).then(() => {
        const copyText = copyBtn.querySelector('.copy-text') as HTMLElement
        const originalText = copyText.textContent
        copyText.textContent = t('copiedButton', interfaceLang)
        copyBtn.classList.add('copied')
        setTimeout(() => {
          copyText.textContent = originalText
          copyBtn.classList.remove('copied')
        }, 2000)
      })
    }
  })

  settingsBtn.addEventListener('click', (e) => {
    e.stopPropagation()
    chrome.runtime.sendMessage({ action: 'openOptions' }, (response) => {
      if (chrome.runtime.lastError || !response?.success) {
        const optionsUrl = chrome.runtime.getURL('src/options/index.html')
        window.open(optionsUrl, '_blank')
      }
    })
  })

  targetLangSelect.addEventListener('change', (e) => {
    console.log('[AI Translator] Language changed to:', (e.target as HTMLSelectElement).value)
    translateCurrentText()
  })
  
  // Fallback for Shadow DOM select
  targetLangSelect.addEventListener('click', (e) => {
    e.stopPropagation()
  })

  await translateCurrentText()
}

function ensurePopupInViewport() {
  if (!popup) return
  
  const rect = popup.getBoundingClientRect()
  const viewportWidth = window.innerWidth
  const viewportHeight = window.innerHeight
  
  if (rect.right > viewportWidth - 10) {
    popup.style.left = `${viewportWidth - rect.width - 10}px`
  }
  if (rect.left < 10) {
    popup.style.left = '10px'
  }
  
  if (rect.bottom > viewportHeight - 10) {
    popup.style.top = `${viewportHeight - rect.height - 10}px`
  }
  if (rect.top < 10) {
    popup.style.top = '10px'
  }
}

async function translateCurrentText() {
  if (!popup || !currentSelection) return

  const loadingEl = popup.querySelector('.ai-translator-loading') as HTMLElement
  const resultEl = popup.querySelector('.ai-translator-result') as HTMLElement
  const copyBtn = popup.querySelector('.ai-translator-copy-btn') as HTMLElement
  const targetLangSelect = popup.querySelector('.ai-translator-select-wrapper select') as HTMLSelectElement

  const targetLang = targetLangSelect.value
  console.log('[AI Translator] Starting translation to:', targetLang)
  
  // Cancel previous request
  if (currentAbortController) {
    currentAbortController.abort()
    currentAbortController = null
  }
  
  // Reset UI immediately
  loadingEl.style.display = 'block'
  resultEl.style.display = 'none'
  resultEl.textContent = ''
  copyBtn.classList.remove('visible')
  isTranslating = true
  
  const controller = new AbortController()
  currentAbortController = controller

  try {
    let hasReceivedContent = false
    
    await translateText({
      text: currentSelection,
      targetLanguage: targetLang,
    }, controller.signal, (text, isComplete) => {
      // Ignore callbacks from aborted requests
      if (controller !== currentAbortController || !popup) return
      
      if (!hasReceivedContent && text.length > 0) {
        loadingEl.style.display = 'none'
        resultEl.style.display = 'block'
        hasReceivedContent = true
        console.log('[AI Translator] First chunk received')
      }
      
      resultEl.textContent = text
      resultEl.style.color = ''
      
      if (isComplete) {
        console.log('[AI Translator] Translation completed')
        copyBtn.classList.add('visible')
      }
    })
  } catch (error) {
    // Ignore abort errors
    if (error instanceof Error && (error.name === 'AbortError' || error.message?.includes('aborted'))) {
      console.log('[AI Translator] Translation cancelled')
      return
    }
    console.error('Translation error:', error)
    if (controller === currentAbortController) {
      loadingEl.style.display = 'none'
      resultEl.style.display = 'block'
      resultEl.textContent = `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
      resultEl.style.color = '#ff4444'
    }
  } finally {
    if (controller === currentAbortController) {
      isTranslating = false
      currentAbortController = null
    }
  }
}

function closePopup() {
  if (popup && shadowRoot) {
    popup.remove()
    popup = null
  }
}

function startDrag(e: MouseEvent) {
  if (!popup) return
  e.preventDefault()
  isDragging = true
  const rect = popup.getBoundingClientRect()
  dragOffset.x = e.clientX - rect.left
  dragOffset.y = e.clientY - rect.top

  document.addEventListener('mousemove', onDrag)
  document.addEventListener('mouseup', stopDrag)
}

function onDrag(e: MouseEvent) {
  if (!isDragging || !popup) return
  popup.style.left = `${e.clientX - dragOffset.x}px`
  popup.style.top = `${e.clientY - dragOffset.y}px`
}

function stopDrag() {
  isDragging = false
  document.removeEventListener('mousemove', onDrag)
  document.removeEventListener('mouseup', stopDrag)
}