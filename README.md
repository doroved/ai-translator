# AI Translator

A Chrome extension that brings AI-powered translation to any website. Select text anywhere, click the translate button, and get high-quality translations instantly. Powered by DeepSeek AI.

## Features

### Universal Translation
- **Select any text** on any website — articles, comments, forums, documentation
- A translate button appears automatically when you select text
- Click to get an instant AI translation in a sleek popup
- The popup is draggable, so you can move it wherever you want

### 15 Languages Supported
Translate to and from: Russian, English, Bulgarian, German, French, Spanish, Italian, Turkish, Portuguese, Dutch, Polish, Czech, Ukrainian, Swedish, and Greek.

### Streaming Translation
Watch the translation appear in real-time, word by word, as the AI generates it. Toggle this off in settings if you prefer the classic wait-and-show approach.

### Twitter / X.com Integration
A "Translate tweet" link appears under every tweet. One click — and the translation shows right below the original text, keeping the context intact.

### Smart Fallback
If you select text that's already in your target language, it automatically translates to your fallback language instead. No more "text is already in Russian" dead ends.

### Thinking Mode
Enable chain-of-thought reasoning for complex texts — the AI "thinks" before translating, which improves accuracy for technical, legal, or nuanced content.

### Two AI Models
- **DeepSeek v4 Flash** — fast and cost-effective (default)
- **DeepSeek v4 Pro** — higher quality for demanding translations

Pricing comparison is shown right in the settings.

### Fully Localized UI
The extension interface speaks your language. Supports all 15 target languages with auto-detection of your browser language on first install.

### Other Nice Touches
- **Copy button** in the translation popup
- **Language switcher** inside the popup — change target language on the fly
- **Glassmorphism design** — dark, modern, non-intrusive
- **Keyboard selection support** — works with Shift + arrow keys too

## How to Use

1. Install the extension
2. Open settings and add your [DeepSeek API key](https://platform.deepseek.com/api_keys)
3. Choose your target language and preferred model
4. Select text on any page and click the translate button that appears
5. Enjoy AI-powered translations

For Twitter/X, simply click "Translate tweet" under any tweet.

## Development

Built with **Bun**, **Vite**, and **TypeScript** using Chrome Extension Manifest V3.

```bash
# Install dependencies
bun install

# Development build
bun run dev

# Production build
bun run build
```

After building, load the `dist/` folder as an unpacked extension in Chrome.

## License

MIT
