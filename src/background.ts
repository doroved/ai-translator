// Background service worker for the AI Translator extension

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    // Open options page on first install
    openOptionsPage()
  }
})

function openOptionsPage() {
  const optionsUrl = chrome.runtime.getURL('src/options/index.html')
  chrome.tabs.create({ url: optionsUrl })
}

// Handle messages from content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'openOptions') {
    openOptionsPage()
    sendResponse({ success: true })
    return true
  }
  
  if (request.action === 'getApiKey') {
    chrome.storage.sync.get('ai-translator-settings', (result) => {
      const settings = result['ai-translator-settings'] || {}
      sendResponse({ apiKey: settings.apiKey })
    })
    return true // Keep message channel open for async
  }
})