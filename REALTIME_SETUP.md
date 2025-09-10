# Real-time Data Setup Guide

Your app now supports real-time data! Here's how to set it up:

## 🚀 **What's New:**

- ✅ **Real-time Weather** - Current temperature, conditions, humidity
- ✅ **Live News** - Latest news and current events
- ✅ **Stock Prices** - Real-time stock market data
- ✅ **Smart Detection** - Automatically detects when real-time data is needed
- ✅ **Gemini Integration** - AI analyzes real-time data and provides insights

## 🔑 **API Keys Setup:**

### **1. OpenWeatherMap (Weather Data)**
- **Free Tier**: 1000 calls/day
- **Get API Key**: https://openweathermap.org/api
- **Steps**:
  1. Sign up for free account
  2. Go to "API Keys" section
  3. Copy your API key
  4. Paste it in `electron/config.ts`

### **2. NewsAPI (News Data)**
- **Free Tier**: 1000 requests/day
- **Get API Key**: https://newsapi.org/
- **Steps**:
  1. Sign up for free account
  2. Go to "API Keys" section
  3. Copy your API key
  4. Paste it in `electron/config.ts`

### **3. Alpha Vantage (Stock Data)**
- **Free Tier**: 25 requests/day
- **Get API Key**: https://www.alphavantage.co/support/#api-key
- **Steps**:
  1. Sign up for free account
  2. Go to "API Keys" section
  3. Copy your API key
  4. Paste it in `electron/config.ts`

## ⚙️ **Configuration:**

Edit `electron/config.ts` and replace the placeholder keys:

```typescript
export const API_CONFIG = {
  OPENWEATHER_API_KEY: "your_actual_openweather_api_key_here",
  NEWS_API_KEY: "your_actual_news_api_key_here",
  ALPHA_VANTAGE_API_KEY: "your_actual_alpha_vantage_api_key_here",
  // ... rest of config
};
```

## 🧪 **Testing:**

After setting up API keys, test these queries:

### **Weather:**
- "What's the temperature in New Delhi?"
- "Weather in Mumbai"
- "How's the climate in Bangalore?"

### **News:**
- "Latest news about AI"
- "What's happening in technology?"
- "Current events in India"

### **Stocks:**
- "Stock price of AAPL"
- "How is Tesla doing?"
- "Market update for Microsoft"

## 🔄 **How It Works:**

1. **User asks a question** (e.g., "temperature in Delhi")
2. **App detects** real-time data need
3. **App fetches** current data from APIs
4. **Gemini analyzes** the real-time data
5. **User gets** comprehensive, current response

## 🚨 **Important Notes:**

- **API Limits**: Free tiers have daily limits
- **Fallback**: If API keys aren't set, app falls back to Gemini's training data
- **Error Handling**: App gracefully handles API failures
- **Security**: Never commit API keys to version control

## 🎯 **Example Response:**

**Before (without real-time data):**
> "I cannot give you the exact temperature of New Delhi right now..."

**After (with real-time data):**
> **Current Weather in New Delhi:**
> - **Temperature**: 28°C (82°F)
> - **Conditions**: Partly cloudy
> - **Humidity**: 65%
> - **Wind Speed**: 12 km/h
> - **Last Updated**: Just now
> 
> The weather is pleasant with comfortable temperatures for outdoor activities.

## 🚀 **Next Steps:**

1. Get your API keys from the links above
2. Update `electron/config.ts` with your keys
3. Restart your app
4. Test with weather, news, and stock queries
5. Enjoy real-time AI responses!

Your app is now powered by **real-time data + Gemini AI**! 🎉

