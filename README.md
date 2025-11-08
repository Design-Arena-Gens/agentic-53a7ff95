# JARVIS - Personal AI Voice Assistant

A sophisticated AI-powered voice assistant for managing daily tasks and e-commerce catalog management across multiple platforms.

## Features

- 🎤 **Voice Interaction**: Speak to JARVIS using voice commands
- 📊 **Catalog Management**: Upload and manage product catalogs for multiple platforms
- 🛍️ **Multi-Platform Support**: Amazon, Flipkart, Meesho, and Myntra
- 🤖 **AI-Powered**: Uses OpenAI GPT for intelligent responses
- 📝 **Smart Processing**: Auto-fill catalog data with AI assistance
- 💬 **Chat Interface**: Text and voice input support
- ⬇️ **Export**: Download updated catalogs in Excel format

## Getting Started

1. **Install Dependencies**
```bash
npm install
```

2. **Configure OpenAI API Key**
Create a `.env.local` file and add your OpenAI API key:
```
OPENAI_API_KEY=your_openai_api_key_here
```

3. **Run Development Server**
```bash
npm run dev
```

4. **Build for Production**
```bash
npm run build
npm start
```

## Usage

### Voice Commands
Click the microphone button and speak to JARVIS. It will transcribe your voice and respond with both text and speech.

### Catalog Management
1. Upload your product catalog (Excel/CSV)
2. Ask JARVIS to help with tasks like:
   - "Fill product titles for all items"
   - "Generate descriptions optimized for Amazon"
   - "Add pricing suggestions"
   - "Create SEO keywords for Flipkart"
   - "Optimize listings for Myntra"
3. Download the updated catalog

### General Tasks
Ask JARVIS to help with daily tasks, reminders, or general assistance.

## Technology Stack

- **Framework**: Next.js 14
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **AI**: OpenAI GPT-4
- **Animation**: Framer Motion
- **Spreadsheet**: SheetJS (xlsx)
- **Voice**: Web Speech API

## Deployment

Deploy to Vercel:
```bash
vercel deploy --prod
```

## License

MIT
