import { translateText } from '@/api/deepseek'
import { getSettings } from '@/storage'
import { t } from '@/locales'

const PROCESSED_TWEETS = new Set<string>()
const TRANSLATED_TWEETS = new Map<string, HTMLElement>()

function initTwitterTranslation() {
  observeTweets()
  processExistingTweets()
}

function observeTweets() {
  const observer = new MutationObserver((mutations) => {
    let shouldProcess = false
    for (const mutation of mutations) {
      if (mutation.addedNodes.length > 0) {
        for (const node of mutation.addedNodes) {
          if (node instanceof HTMLElement) {
            if (node.matches('article[data-testid="tweet"], article[role="article"]') ||
                node.querySelector('article[data-testid="tweet"], article[role="article"]')) {
              shouldProcess = true
              break
            }
          }
        }
        if (shouldProcess) break
      }
    }
    if (shouldProcess) {
      setTimeout(processExistingTweets, 500)
    }
  })

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  })
}

function processExistingTweets() {
  const selectors = [
    'article[data-testid="tweet"]',
    'article[role="article"]',
    '[data-testid="cellInnerDiv"] article',
  ]

  const tweets = new Set<Element>()
  for (const selector of selectors) {
    document.querySelectorAll(selector).forEach(tweet => tweets.add(tweet))
  }

  tweets.forEach((tweet) => {
    const tweetId = getTweetId(tweet)
    if (!tweetId || PROCESSED_TWEETS.has(tweetId)) return

    const textContainer = tweet.querySelector('[data-testid="tweetText"]')
    if (!textContainer || !textContainer.textContent?.trim()) return

    PROCESSED_TWEETS.add(tweetId)
    addTranslateLink(tweet, tweetId)
  })
}

function getTweetId(tweet: Element): string | null {
  const link = tweet.querySelector('a[href*="/status/"]')
  if (link) {
    const match = link.getAttribute('href')?.match(/\/status\/(\d+)/)
    if (match) return match[1]
  }

  const timeEl = tweet.querySelector('time')
  if (timeEl) {
    const datetime = timeEl.getAttribute('datetime')
    if (datetime) {
      const userLink = tweet.querySelector('a[href^="/"]')
      const userHandle = userLink?.getAttribute('href')?.split('/')[1]
      if (userHandle) {
        return `${userHandle}-${datetime}`
      }
      return datetime
    }
  }

  const uniqueAttr = tweet.getAttribute('aria-labelledby')
  if (uniqueAttr) return uniqueAttr

  const textContent = tweet.textContent || ''
  return textContent.slice(0, 150)
}

async function addTranslateLink(tweet: Element, tweetId: string) {
  const textContainer = tweet.querySelector('[data-testid="tweetText"]')
  if (!textContainer) return

  if (tweet.querySelector('.ai-translator-tweet-link')) return

  const settings = await getSettings()
  const interfaceLang = settings.interfaceLang

  const translateLink = document.createElement('div')
  translateLink.className = 'ai-translator-tweet-link'
  translateLink.style.cssText = `
    margin-top: 8px;
    display: flex;
    align-items: center;
  `

  const linkButton = document.createElement('a')
  linkButton.href = '#'
  linkButton.className = 'ai-translator-tweet-btn'
  linkButton.style.cssText = `
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: #1d9bf0;
    font-size: 14px;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    cursor: pointer;
    text-decoration: none;
    padding: 4px 0;
    user-select: none;
    background: none;
    border: none;
  `
  linkButton.innerHTML = `
    <span>${t('translateTweet', interfaceLang)}</span>
    <svg width="15" height="15" viewBox="0 0 19 19" fill="none" xmlns="http://www.w3.org/2000/svg" style="flex-shrink: 0;">
      <path d="M1.85295 4.86015V12.4035C1.85295 12.7953 2.05334 13.1545 2.38029 13.3504L8.70832 17.1167C8.72427 17.1262 8.7404 17.1353 8.75668 17.1439L11.8727 19L11.8621 17.3672L11.8685 16.4605L11.8717 16.4747V16.1699C11.8717 15.9893 11.9613 15.8272 12.0993 15.7262L12.3015 15.6059L12.3991 15.5494L12.394 15.5508L16.091 13.3504C16.418 13.1545 16.6184 12.7953 16.6184 12.4035V4.86015C16.6184 4.46829 16.418 4.10909 16.091 3.91316L9.76299 0.146947C9.43604 -0.0489825 9.03527 -0.0489825 8.70832 0.146947L2.38029 3.92404C2.05334 4.11997 1.85295 4.47918 1.85295 4.86015Z" fill="currentColor"/>
      <path d="M6.68257 5.19787C7.10444 4.77336 7.77943 4.77336 8.2013 5.19787C8.50446 5.49621 8.60497 5.92588 8.50281 6.3113L11.4143 8.05411C11.4193 8.04902 11.4243 8.04396 11.4294 8.03894C11.8513 7.61442 12.5263 7.61442 12.9481 8.03894C13.4017 8.48522 13.4017 9.2254 12.9481 9.67168C12.5263 10.0962 11.8513 10.0962 11.4294 9.67168C11.111 9.35838 11.0162 8.90024 11.1448 8.50062L11.1341 8.50683L8.24372 6.78659C8.23005 6.80156 8.21591 6.81624 8.2013 6.83062C7.77943 7.25514 7.10444 7.25514 6.68257 6.83062C6.22906 6.38434 6.22906 5.64416 6.68257 5.19787Z" fill="white"/>
      <path d="M8.50819 11.5811L11.3455 9.88917L10.8182 9.58439L8.2574 11.1016C8.23971 11.0816 8.2212 11.062 8.20187 11.043C7.78 10.6185 7.10501 10.6185 6.68314 11.043C6.22963 11.4893 6.22963 12.2295 6.68314 12.6757C7.10501 13.1003 7.78 13.1003 8.20187 12.6757C8.50012 12.3822 8.60222 11.9616 8.50819 11.5811Z" fill="white"/>
    </svg>
  `

  linkButton.addEventListener('click', (e) => {
    e.preventDefault()
    e.stopPropagation()
    handleTweetTranslation(tweet, tweetId, translateLink, linkButton, interfaceLang)
  })

  translateLink.appendChild(linkButton)
  textContainer.parentElement?.appendChild(translateLink)
}

async function handleTweetTranslation(
  tweet: Element,
  tweetId: string,
  linkElement: HTMLElement,
  linkButton: HTMLElement,
  interfaceLang: string
) {
  const span = linkButton.querySelector('span')!

  // If already translated, remove it
  if (TRANSLATED_TWEETS.has(tweetId)) {
    const existing = TRANSLATED_TWEETS.get(tweetId)
    if (existing) {
      existing.remove()
      TRANSLATED_TWEETS.delete(tweetId)
    }
    linkButton.style.opacity = '1'
    linkButton.style.pointerEvents = 'auto'
    span.textContent = t('translateTweet', interfaceLang)
    return
  }

  // Show loader state
  linkButton.style.opacity = '0.6'
  linkButton.style.pointerEvents = 'none'
  span.textContent = t('translatingText', interfaceLang)

  // Get tweet text
  const tweetText = extractTweetText(tweet)
  if (!tweetText) {
    span.textContent = t('tweetTextNotFound', interfaceLang)
    linkButton.style.opacity = '1'
    linkButton.style.pointerEvents = 'auto'
    return
  }

  const settings = await getSettings()
  const targetLang = settings.targetLanguage || 'ru'
  const useStream = settings.streamMode

  // Create translation container (hidden initially)
  const translationContainer = document.createElement('div')
  translationContainer.className = 'ai-translator-tweet-translation'
  translationContainer.style.cssText = `
    margin-top: 12px;
    padding: 16px;
    background: rgba(29, 155, 240, 0.1);
    border: 1px solid rgba(29, 155, 240, 0.2);
    border-radius: 12px;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    display: none;
  `

  const translationContent = document.createElement('div')
  translationContent.className = 'ai-translator-tweet-translation-text'
  translationContent.style.cssText = `
    font-size: 15px;
    line-height: 1.5;
    color: #e7e9ea;
    white-space: pre-wrap;
    word-wrap: break-word;
  `
  translationContent.textContent = ''
  translationContainer.appendChild(translationContent)

  linkElement.parentElement?.appendChild(translationContainer)

  try {
    if (useStream) {
      // Streaming translation
      await translateText({
        text: tweetText,
        targetLanguage: targetLang,
      }, undefined, (text, isComplete) => {
        translationContent.textContent = text

        if (!isComplete) {
          // Show container on first chunk
          if (translationContainer.style.display === 'none') {
            translationContainer.style.display = 'block'
          }
        } else {
          // Complete
          linkButton.style.opacity = '1'
          linkButton.style.pointerEvents = 'auto'
          span.textContent = t('hideTranslation', interfaceLang)
        }
      })
    } else {
      // Non-streaming translation
      const result = await translateText({
        text: tweetText,
        targetLanguage: targetLang,
      })

      translationContent.textContent = result.translatedText
      translationContainer.style.display = 'block'
      linkButton.style.opacity = '1'
      linkButton.style.pointerEvents = 'auto'
      span.textContent = t('hideTranslation', interfaceLang)
    }

    TRANSLATED_TWEETS.set(tweetId, translationContainer)
  } catch (error) {
    translationContainer.remove()
    span.textContent = t('translationError', interfaceLang)
    linkButton.style.opacity = '1'
    linkButton.style.pointerEvents = 'auto'
    console.error('Translation error:', error)
  }
}

function extractTweetText(tweet: Element): string {
  const textContainer = tweet.querySelector('[data-testid="tweetText"]')
  if (!textContainer) return ''

  let text = ''
  const walker = document.createTreeWalker(
    textContainer,
    NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT,
    null,
    false
  )

  let node: Node | null
  while ((node = walker.nextNode())) {
    if (node.nodeType === Node.TEXT_NODE) {
      text += node.textContent
    } else if (node instanceof HTMLElement) {
      if (node.tagName === 'A') {
        text += node.textContent
      } else if (node.tagName === 'IMG') {
        const alt = node.getAttribute('alt')
        if (alt) text += alt
      }
    }
  }

  return text.trim().replace(/\s+/g, ' ')
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initTwitterTranslation)
} else {
  initTwitterTranslation()
}
