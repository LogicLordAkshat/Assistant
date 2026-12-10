# Markov Assistant

An AI-powered desktop assistant that floats on top of your screen. Capture a screenshot, record audio, or just type a question, and get help with coding problems, debugging, and everyday tasks, powered by Google Gemini.

![Markov AI](public/Markov%20AI.png)

## Features

- **Transparent, always-on-top overlay** built with Electron, so it stays within reach while you work
- **Screenshot analysis**: capture your screen and let Gemini extract and solve the problem shown
- **Solution generation and debugging**: get a solution, then add more screenshots to debug it
- **Audio analysis**: send audio files or recordings for transcription and analysis
- **Chat with Gemini**: ask questions directly from the overlay
- **Real-time data**: weather, news, and stock queries are detected automatically and answered with live data
- **Global keyboard shortcuts** to control everything without touching the mouse
- **Light/dark theme** toggle

## Tech Stack

| Area | Technology |
| --- | --- |
| Desktop shell | Electron 33 |
| UI | React 18, TypeScript, Tailwind CSS, Radix UI |
| Build tooling | Vite, electron-builder |
| AI | Google Gemini (`gemini-2.5-flash`) via `@google/generative-ai` |
| Screen capture / OCR | `screenshot-desktop`, `sharp`, `tesseract.js` |
| Live data (optional) | OpenWeatherMap, NewsAPI, Alpha Vantage |

## Prerequisites

- [Node.js](https://nodejs.org/) (v18 or newer recommended)
- Git
- A Gemini API key from [Google AI Studio](https://makersuite.google.com/app/apikey)

## Getting Started

1. **Clone the repository**

   ```bash
   git clone https://github.com/LogicLordAkshat/Assistant.git
   cd Assistant
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Configure environment variables**

   Create a `.env` file in the project root:

   ```env
   GEMINI_API_KEY=your_gemini_api_key_here

   # Optional: enables real-time weather, news and stock answers
   OPENWEATHER_API_KEY=your_openweathermap_key
   NEWS_API_KEY=your_newsapi_key
   ALPHA_VANTAGE_API_KEY=your_alpha_vantage_key
   ```

   > Never commit your `.env` file or API keys to version control.

## Running the App

### Development

Run both of these, each in its own terminal:

```bash
# Terminal 1: start the Vite dev server
npm run dev -- --port 5180

# Terminal 2: compile and launch Electron
NODE_ENV=development npm run electron:dev
```

Alternatively, a single command starts both:

```bash
npm run app:dev
```

### Production build

```bash
npm run build        # type-check and build the renderer
npm run app:build    # build and package the app with electron-builder
```

Installers and packaged apps are written to the `release/` folder (DMG/ZIP on macOS, NSIS/portable on Windows, AppImage/deb on Linux).

## Keyboard Shortcuts

Use `Cmd` on macOS and `Ctrl` on Windows/Linux.

| Shortcut | Action |
| --- | --- |
| `Cmd/Ctrl + Shift + Space` | Show and center the window |
| `Cmd/Ctrl + B` | Toggle window visibility |
| `Cmd/Ctrl + H` | Take a screenshot |
| `Cmd/Ctrl + Enter` | Process screenshots and get a solution |
| `Cmd/Ctrl + R` | Cancel requests and reset the queue |
| `Cmd/Ctrl + Arrow keys` | Move the window |
| `Cmd/Ctrl + Q` | Quit the app |

## Real-Time Data Setup

Markov Assistant can answer questions about current weather, news, and stock prices. When a query looks like it needs live data, the app fetches it from the relevant API and hands it to Gemini for analysis. If a key is missing, it falls back to Gemini's own knowledge.

| Data | Provider | Free tier | Get a key |
| --- | --- | --- | --- |
| Weather | OpenWeatherMap | 1000 calls/day | https://openweathermap.org/api |
| News | NewsAPI | 1000 requests/day | https://newsapi.org/ |
| Stocks | Alpha Vantage | 25 requests/day | https://www.alphavantage.co/support/#api-key |

Add the keys to your `.env` file as shown above. See [REALTIME_SETUP.md](REALTIME_SETUP.md) for more detail and example queries.

## Project Structure

```
Assistant/
├── electron/          # Main process: window, shortcuts, IPC, screenshots, Gemini helper
│   ├── main.ts
│   ├── LLMHelper.ts       # Gemini calls (chat, image, audio, solutions)
│   ├── ProcessingHelper.ts
│   ├── ScreenshotHelper.ts
│   ├── WindowHelper.ts
│   ├── shortcuts.ts
│   ├── ipcHandlers.ts
│   ├── preload.ts
│   └── config.ts          # Real-time data patterns and endpoints
├── src/               # React renderer (Vite)
│   ├── _pages/            # Queue, Solutions, Debug views
│   ├── components/
│   ├── contexts/
│   └── types/
├── worker-script/     # Node worker thread scripts
├── public/            # Static assets
└── vite.config.js     # Dev server on port 5180
```

## Troubleshooting

- **App won't start:** make sure nothing else is using port 5180.
  ```bash
  lsof -i :5180
  kill <PID>
  ```
- **Dependency errors:** delete `node_modules` and `package-lock.json`, run `npm install` again, then retry.
- **Window won't close:** the X button is a known issue. Quit with `Cmd/Ctrl + Q`, or end the process from Activity Monitor / Task Manager.
- **Windows and Linux:** support is still being improved, and macOS is the most tested platform.

## Contributing

Pull requests are welcome. Please open a PR describing your change and what you tested.

## License

Licensed under the terms in the [LICENSE](LICENSE) file.
