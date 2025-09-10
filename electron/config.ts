// Configuration file for API keys and settings
export const API_CONFIG = {
  // OpenWeatherMap API (Free tier: 1000 calls/day)
  // Get your API key from: https://openweathermap.org/api
  OPENWEATHER_API_KEY: "3d7f9336a21decf18a230a9817a72747",
  
  // NewsAPI (Free tier: 1000 requests/day)
  // Get your API key from: https://newsapi.org/
  NEWS_API_KEY: "6a54860a96834cb1a95522b05e0d2497",
  
  // Alpha Vantage API (Free tier: 25 requests/day)
  // Get your API key from: https://www.alphavantage.co/support/#api-key
  ALPHA_VANTAGE_API_KEY: "X06UGYP4LAD6K96B",
  
  // Fallback to environment variables if available
  get openWeatherApiKey() {
    return process.env.OPENWEATHER_API_KEY || this.OPENWEATHER_API_KEY;
  },
  
  get newsApiKey() {
    return process.env.NEWS_API_KEY || this.NEWS_API_KEY;
  },
  
  get alphaVantageApiKey() {
    return process.env.ALPHA_VANTAGE_API_KEY || this.ALPHA_VANTAGE_API_KEY;
  }
};

// Real-time data detection patterns
export const REAL_TIME_PATTERNS = {
  WEATHER: [
    'temperature', 'weather', 'climate', 'forecast', 'rain', 'snow', 'sunny', 'cloudy',
    'humidity', 'wind', 'storm', 'hot', 'cold', 'degrees', 'celsius', 'fahrenheit',
    'tell temperature', 'what temperature', 'current temperature', 'temp'
  ],
  NEWS: [
    'news', 'latest', 'current events', 'breaking', 'recent', 'today', 'happening',
    'update', 'developments', 'headlines', 'stories'
  ],
  STOCKS: [
    'stock', 'stocks', 'price', 'market', 'trading', 'invest', 'investment',
    'portfolio', 'nasdaq', 'dow jones', 's&p', 'crypto', 'bitcoin', 'ethereum'
  ]
};

// API endpoints
export const API_ENDPOINTS = {
  OPENWEATHER: 'https://api.openweathermap.org/data/2.5/weather',
  NEWS: 'https://newsapi.org/v2/everything',
  ALPHA_VANTAGE: 'https://www.alphavantage.co/query'
};
