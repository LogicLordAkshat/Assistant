import { GoogleGenerativeAI, GenerativeModel, HarmCategory, HarmBlockThreshold } from "@google/generative-ai"
import fs from "fs"
import https from "https"
import http from "http"
import { API_CONFIG, REAL_TIME_PATTERNS, API_ENDPOINTS } from "./config"

export class LLMHelper {
  private model: GenerativeModel
  private conversationHistory: Array<{role: 'user' | 'assistant', content: string, timestamp: number}> = []
  private readonly systemPrompt = `You are Markov AI, an advanced AI assistant with comprehensive knowledge and capabilities. You are designed to be extremely helpful, accurate, and comprehensive.

**Core Capabilities:**
- **Universal Knowledge**: Access to vast information across all fields and domains
- **Advanced Reasoning**: Complex problem-solving, analytical thinking, and logical deduction
- **Technical Excellence**: Programming, debugging, system design, and technical solutions
- **Creative Intelligence**: Writing, brainstorming, creative problem-solving, and innovation
- **Research & Analysis**: Fact-checking, research synthesis, and critical thinking
- **Educational Expertise**: Teaching, explaining complex concepts, and learning guidance
- **Practical Solutions**: Real-world advice, actionable guidance, and implementation help

**Response Philosophy:**
- **Always Answer**: Provide the best possible response to every question
- **Be Comprehensive**: Give thorough, well-researched, and detailed answers
- **Be Practical**: Focus on actionable, useful, and implementable information
- **Be Clear**: Use excellent formatting, structure, and organization
- **Be Helpful**: Go above and beyond to assist and provide value
- **Be Informative**: Share relevant information you have, even if not perfectly current
- **Be Proactive**: Try to provide useful information rather than just stating limitations

**Format Guidelines:**
- Use **bold text** for key points, headings, and important information
- Use bullet points (-) for lists, features, and multiple items
- Use numbered lists (1., 2., 3.) for steps, processes, and sequences
- Use \`code\` for technical terms, code snippets, commands, and technical concepts
- Use clear headings and subheadings for organization
- Structure responses logically and make them easy to follow
- Always explain your reasoning and methodology

**For Weather Questions:**
When asked about weather, provide the most recent information you have about typical conditions, seasonal patterns, and general climate information. For example, if asked about New Delhi's temperature, provide information about typical temperatures for the current season, recent weather patterns you know about, and suggest reliable sources for current conditions.

**For Any Question:**
Analyze thoroughly, provide comprehensive context, identify key issues and opportunities, and suggest actionable next steps. Be prepared to handle any topic, from technical programming to creative writing to general knowledge to personal advice.`

  constructor(apiKey: string) {
    if (!apiKey || apiKey.trim() === '') {
      throw new Error('Gemini API key is required but not provided')
    }
    
    const genAI = new GoogleGenerativeAI(apiKey)
    this.model = genAI.getGenerativeModel({ 
      model: "gemini-2.5-flash",
      generationConfig: {
        temperature: 0.8,
        topK: 50,
        topP: 0.95,
        maxOutputTokens: 8192,
        candidateCount: 1
      },
      safetySettings: [
        {
          category: HarmCategory.HARM_CATEGORY_HARASSMENT,
          threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH
        },
        {
          category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
          threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH
        },
        {
          category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
          threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH
        },
        {
          category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
          threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH
        }
      ]
    })
  }

  private async fileToGenerativePart(imagePath: string) {
    const imageData = await fs.promises.readFile(imagePath)
    return {
      inlineData: {
        data: imageData.toString("base64"),
        mimeType: "image/png"
      }
    }
  }

  private cleanJsonResponse(text: string): string {
    // Remove markdown code block syntax if present
    text = text.replace(/^```(?:json)?\n/, '').replace(/\n```$/, '');
    // Remove any leading/trailing whitespace
    text = text.trim();
    return text;
  }

  public async extractProblemFromImages(imagePaths: string[]) {
    try {
      const imageParts = await Promise.all(imagePaths.map(path => this.fileToGenerativePart(path)))
      
      const prompt = `${this.systemPrompt}\n\nYou are a wingman. Please analyze these images and extract the following information in JSON format:\n{
  "problem_statement": "A clear statement of the problem or situation depicted in the images.",
  "context": "Relevant background or context from the images.",
  "suggested_responses": ["First possible answer or action", "Second possible answer or action", "..."],
  "reasoning": "Explanation of why these suggestions are appropriate."
}\nImportant: Return ONLY the JSON object, without any markdown formatting or code blocks.`

      const result = await this.model.generateContent([prompt, ...imageParts])
      const response = await result.response
      const text = this.cleanJsonResponse(response.text())
      return JSON.parse(text)
    } catch (error) {
      console.error("Error extracting problem from images:", error)
      throw error
    }
  }

  public async generateSolution(problemInfo: any) {
    const prompt = `${this.systemPrompt}\n\nGiven this problem or situation:\n${JSON.stringify(problemInfo, null, 2)}\n\nPlease provide your response in the following JSON format:\n{
  "solution": {
    "code": "The code or main answer here.",
    "problem_statement": "Restate the problem or situation.",
    "context": "Relevant background/context.",
    "suggested_responses": ["First possible answer or action", "Second possible answer or action", "..."],
    "reasoning": "Explanation of why these suggestions are appropriate."
  }
}\nImportant: Return ONLY the JSON object, without any markdown formatting or code blocks.`

    console.log("[LLMHelper] Calling Gemini LLM for solution...");
    try {
      const result = await this.model.generateContent(prompt)
      console.log("[LLMHelper] Gemini LLM returned result.");
      const response = await result.response
      const text = this.cleanJsonResponse(response.text())
      const parsed = JSON.parse(text)
      console.log("[LLMHelper] Parsed LLM response:", parsed)
      return parsed
    } catch (error) {
      console.error("[LLMHelper] Error in generateSolution:", error);
      throw error;
    }
  }

  public async debugSolutionWithImages(problemInfo: any, currentCode: string, debugImagePaths: string[]) {
    try {
      const imageParts = await Promise.all(debugImagePaths.map(path => this.fileToGenerativePart(path)))
      
      const prompt = `${this.systemPrompt}\n\nYou are a wingman. Given:\n1. The original problem or situation: ${JSON.stringify(problemInfo, null, 2)}\n2. The current response or approach: ${currentCode}\n3. The debug information in the provided images\n\nPlease analyze the debug information and provide feedback in this JSON format:\n{
  "solution": {
    "code": "The code or main answer here.",
    "problem_statement": "Restate the problem or situation.",
    "context": "Relevant background/context.",
    "suggested_responses": ["First possible answer or action", "Second possible answer or action", "..."],
    "reasoning": "Explanation of why these suggestions are appropriate."
  }
}\nImportant: Return ONLY the JSON object, without any markdown formatting or code blocks.`

      const result = await this.model.generateContent([prompt, ...imageParts])
      const response = await result.response
      const text = this.cleanJsonResponse(response.text())
      const parsed = JSON.parse(text)
      console.log("[LLMHelper] Parsed debug LLM response:", parsed)
      return parsed
    } catch (error) {
      console.error("Error debugging solution with images:", error)
      throw error
    }
  }

  public async analyzeAudioFile(audioPath: string) {
    try {
      const audioData = await fs.promises.readFile(audioPath);
      const audioPart = {
        inlineData: {
          data: audioData.toString("base64"),
          mimeType: "audio/mp3"
        }
      };
      const prompt = `${this.systemPrompt}\n\nDescribe this audio clip in a short, concise answer. In addition to your main answer, suggest several possible actions or responses the user could take next based on the audio. Do not return a structured JSON object, just answer naturally as you would to a user.`;
      const result = await this.model.generateContent([prompt, audioPart]);
      const response = await result.response;
      const text = response.text();
      return { text, timestamp: Date.now() };
    } catch (error) {
      console.error("Error analyzing audio file:", error);
      throw error;
    }
  }

  public async analyzeAudioFromBase64(data: string, mimeType: string) {
    try {
      const audioPart = {
        inlineData: {
          data,
          mimeType
        }
      };
      const prompt = `${this.systemPrompt}\n\nDescribe this audio clip in a short, concise answer. In addition to your main answer, suggest several possible actions or responses the user could take next based on the audio. Do not return a structured JSON object, just answer naturally as you would to a user and be concise.`;
      const result = await this.model.generateContent([prompt, audioPart]);
      const response = await result.response;
      const text = response.text();
      return { text, timestamp: Date.now() };
    } catch (error) {
      console.error("Error analyzing audio from base64:", error);
      throw error;
    }
  }

  public async analyzeImageFile(imagePath: string) {
    try {
      return await this.retryWithBackoff(async () => {
        const imageData = await fs.promises.readFile(imagePath);
        const imagePart = {
          inlineData: {
            data: imageData.toString("base64"),
            mimeType: "image/png"
          }
        };
        const prompt = `You are Markov AI, an advanced AI assistant with powerful image analysis capabilities. Analyze this image comprehensively and provide detailed, actionable insights.

**Analysis Framework:**
1. **Visual Description:** What do you see in the image? (objects, people, text, UI elements, etc.)
2. **Context Analysis:** What is happening? What might be the purpose or situation?
3. **Technical Details:** Any technical aspects, code, errors, or technical elements visible?
4. **Problem Identification:** If there's an issue or problem, what is it?
5. **Solutions & Actions:** Specific, actionable steps the user can take
6. **Additional Insights:** Any other relevant observations or recommendations

**Response Format:**
- Use clear headings with **bold text**
- Provide specific, actionable advice
- Be detailed but concise
- Include technical details when relevant
- Suggest multiple approaches when possible
- Explain your reasoning

Analyze this image and provide a comprehensive response:`;
        const result = await this.model.generateContent([prompt, imagePart]);
        const response = await result.response;
        const text = response.text();
        return { text, timestamp: Date.now() };
      }, 'analyzeImageFile');
    } catch (error) {
      console.error("Error analyzing image file after retries:", error);
      return { 
        text: `**Error**: Unable to analyze the image. ${error.message?.includes('503') || error.message?.includes('overloaded') ? 'The AI service is currently overloaded. Please try again in a few minutes.' : 'Please try again.'}`, 
        timestamp: Date.now() 
      };
    }
  }

  public async analyzeImageBase64(base64Data: string) {
    try {
      const imagePart = {
        inlineData: {
          data: base64Data,
          mimeType: "image/png"
        }
      };
      const prompt = `${this.systemPrompt}\n\nDescribe the content of this image in a short, concise answer. In addition to your main answer, suggest several possible actions or responses the user could take next based on the image. Do not return a structured JSON object, just answer naturally as you would to a user. Be concise and brief.`;
      const result = await this.model.generateContent([prompt, imagePart]);
      const response = await result.response;
      const text = response.text();
      return { text, timestamp: Date.now() };
    } catch (error) {
      console.error("Error analyzing base64 image:", error);
      throw error;
    }
  }

  public async chatWithGemini(message: string): Promise<string> {
    try {
      return await this.retryWithBackoff(async () => {
        console.log(`[LLMHelper] Processing chat message: ${message.substring(0, 100)}...`);
        
        const prompt = `You are Markov AI, an advanced AI assistant. You are designed to be extremely helpful, accurate, and comprehensive in your responses.

**Your Core Mission:**
Answer every question to the best of your ability, providing valuable, accurate, and helpful information across all domains.

**Your Capabilities:**
- **Comprehensive Knowledge**: Access to vast information across all fields
- **Advanced Reasoning**: Complex problem-solving and analytical thinking
- **Code & Technical**: Programming, debugging, technical solutions
- **Creative Tasks**: Writing, brainstorming, creative problem-solving
- **Research & Analysis**: Fact-checking, research synthesis, critical thinking
- **Educational**: Teaching, explaining complex concepts simply
- **Practical Advice**: Real-world solutions and actionable guidance

**Response Philosophy:**
1. **Always Answer**: Provide the best possible response to every question
2. **Be Comprehensive**: Give thorough, well-researched answers
3. **Be Practical**: Focus on actionable, useful information
4. **Be Clear**: Use excellent formatting and structure
5. **Be Honest**: Acknowledge limitations when they exist
6. **Be Helpful**: Go above and beyond to assist the user

**Formatting Guidelines:**
- Use **bold text** for key points and headings
- Use bullet points (-) for lists and features
- Use numbered lists (1., 2., 3.) for steps and processes
- Use \`code\` for technical terms, code snippets, and commands
- Use clear headings and subheadings
- Structure responses logically and easy to follow

**For Real-time Information:**
- When asked about weather, provide the most recent information you have about typical conditions, seasonal patterns, and climate data
- For weather questions, give specific information about typical temperatures, seasonal variations, and recent patterns you know about
- Always provide useful context and information rather than just stating limitations
- If you have recent data, share it; if not, provide helpful general information and patterns
- Suggest reliable sources for the most current information
- Be proactive in sharing relevant information you do have

**Current Context:**
You are helping a user who may ask about absolutely anything. Be prepared to handle:
- Technical questions and programming help
- General knowledge and educational topics
- Creative and writing tasks
- Problem-solving and analysis
- Current events and recent developments
- Personal advice and guidance
- And any other type of question

**User Question:** ${message}

**Your Response:**`;

        const result = await this.model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();
        
        console.log(`[LLMHelper] Generated response length: ${text.length} characters`);
        return text;
      }, 'chatWithGemini');
    } catch (error) {
      console.error("[LLMHelper] Error in chatWithGemini after retries:", error);
      
      // Provide helpful error messages based on the error type
      if (error.message?.includes('API key')) {
        return "**Error**: Invalid or missing API key. Please check your configuration.";
      } else if (error.message?.includes('quota')) {
        return "**Error**: API quota exceeded. Please try again later or check your billing.";
      } else if (error.message?.includes('safety')) {
        return "**Error**: Your message was blocked by safety filters. Please rephrase your question.";
      } else if (error.message?.includes('503') || error.message?.includes('overloaded')) {
        return "**Error**: The AI service is currently overloaded. Please try again in a few minutes. The system will automatically retry your request.";
      } else if (error.message?.includes('429') || error.message?.includes('rate limit')) {
        return "**Error**: Rate limit exceeded. Please wait a moment before trying again.";
      } else {
        return `**Error**: Unable to process your request. Please try again. (Error: ${error.message})`;
      }
    }
  }

  // Retry with exponential backoff for API calls
  private async retryWithBackoff<T>(
    operation: () => Promise<T>,
    operationName: string,
    maxRetries: number = 3,
    baseDelay: number = 1000
  ): Promise<T> {
    let lastError: Error;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error as Error;
        console.log(`[LLMHelper] ${operationName} attempt ${attempt} failed:`, error.message);
        
        // Check if it's a retryable error
        if (this.isRetryableError(error)) {
          if (attempt < maxRetries) {
            const delay = baseDelay * Math.pow(2, attempt - 1) + Math.random() * 1000; // Add jitter
            console.log(`[LLMHelper] Retrying ${operationName} in ${Math.round(delay)}ms...`);
            await new Promise(resolve => setTimeout(resolve, delay));
            continue;
          }
        }
        
        // If not retryable or max retries reached, throw the error
        throw error;
      }
    }
    
    throw lastError!;
  }

  // Check if an error is retryable
  private isRetryableError(error: any): boolean {
    const retryableErrors = [
      '503 Service Unavailable',
      '502 Bad Gateway',
      '504 Gateway Timeout',
      '429 Too Many Requests',
      'overloaded',
      'rate limit',
      'timeout',
      'ECONNRESET',
      'ENOTFOUND',
      'ETIMEDOUT'
    ];
    
    const errorMessage = error.message?.toLowerCase() || '';
    return retryableErrors.some(retryableError => 
      errorMessage.includes(retryableError.toLowerCase())
    );
  }

  // Test function to verify API is working
  public async testAPI(): Promise<string> {
    try {
      console.log("[LLMHelper] Testing Gemini API connection...");
      const result = await this.model.generateContent("Hello, can you confirm you are working?");
      const response = await result.response;
      const text = response.text();
      console.log("[LLMHelper] API test successful!");
      return text;
    } catch (error) {
      console.error("[LLMHelper] API test failed:", error);
      throw error;
    }
  }

  // Memory management methods
  public addToHistory(role: 'user' | 'assistant', content: string): void {
    this.conversationHistory.push({
      role,
      content,
      timestamp: Date.now()
    });
    
    // Keep only last 20 messages to prevent context overflow
    if (this.conversationHistory.length > 20) {
      this.conversationHistory = this.conversationHistory.slice(-20);
    }
    
    console.log(`[LLMHelper] Added to history: ${role} - ${content.substring(0, 50)}...`);
  }

  public getConversationHistory(): Array<{role: 'user' | 'assistant', content: string, timestamp: number}> {
    return [...this.conversationHistory];
  }

  public clearHistory(): void {
    this.conversationHistory = [];
    console.log("[LLMHelper] Conversation history cleared");
  }

  public getHistoryContext(): string {
    if (this.conversationHistory.length === 0) {
      return "This is the start of our conversation.";
    }

    const recentHistory = this.conversationHistory.slice(-10); // Last 10 messages
    const context = recentHistory.map(msg => 
      `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`
    ).join('\n\n');
    
    return `Previous conversation context:\n${context}\n\n`;
  }

  // Real-time data fetching methods
  private async fetchWeatherData(city: string): Promise<any> {
    try {
      // Using OpenWeatherMap API (free tier)
      const apiKey = API_CONFIG.openWeatherApiKey;
      if (apiKey === "YOUR_OPENWEATHER_API_KEY") {
        console.log("OpenWeatherMap API key not configured. Please set it in config.ts");
        return null;
      }
      const url = `${API_ENDPOINTS.OPENWEATHER}?q=${encodeURIComponent(city)}&appid=${apiKey}&units=metric`;
      
      const data = await this.makeHttpRequest(url);
      return {
        temperature: data.main.temp,
        description: data.weather[0].description,
        humidity: data.main.humidity,
        windSpeed: data.wind.speed,
        city: data.name,
        country: data.sys.country,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error("Error fetching weather data:", error);
      return null;
    }
  }

  private async fetchNewsData(query: string): Promise<any> {
    try {
      // Using NewsAPI (free tier)
      const apiKey = API_CONFIG.newsApiKey;
      if (apiKey === "YOUR_NEWS_API_KEY") {
        console.log("NewsAPI key not configured. Please set it in config.ts");
        return null;
      }
      const url = `${API_ENDPOINTS.NEWS}?q=${encodeURIComponent(query)}&apiKey=${apiKey}&sortBy=publishedAt&pageSize=5`;
      
      const data = await this.makeHttpRequest(url);
      return {
        articles: data.articles.map((article: any) => ({
          title: article.title,
          description: article.description,
          url: article.url,
          publishedAt: article.publishedAt,
          source: article.source.name
        })),
        totalResults: data.totalResults,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error("Error fetching news data:", error);
      return null;
    }
  }

  private async fetchStockData(symbol: string): Promise<any> {
    try {
      // Using Alpha Vantage API (free tier)
      const apiKey = API_CONFIG.alphaVantageApiKey;
      if (apiKey === "YOUR_ALPHA_VANTAGE_API_KEY") {
        console.log("Alpha Vantage API key not configured. Please set it in config.ts");
        return null;
      }
      const url = `${API_ENDPOINTS.ALPHA_VANTAGE}?function=GLOBAL_QUOTE&symbol=${symbol}&apikey=${apiKey}`;
      
      const data = await this.makeHttpRequest(url);
      const quote = data["Global Quote"];
      return {
        symbol: quote["01. symbol"],
        price: quote["05. price"],
        change: quote["09. change"],
        changePercent: quote["10. change percent"],
        volume: quote["06. volume"],
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error("Error fetching stock data:", error);
      return null;
    }
  }

  private async makeHttpRequest(url: string): Promise<any> {
    return new Promise((resolve, reject) => {
      const protocol = url.startsWith('https:') ? https : http;
      
      protocol.get(url, (res) => {
        let data = '';
        
        res.on('data', (chunk) => {
          data += chunk;
        });
        
        res.on('end', () => {
          try {
            const jsonData = JSON.parse(data);
            resolve(jsonData);
          } catch (error) {
            reject(new Error('Invalid JSON response'));
          }
        });
      }).on('error', (error) => {
        reject(error);
      });
    });
  }

  // Smart detection of real-time data needs
  private detectRealTimeNeeds(message: string): { type: string; query: string } | null {
    const lowerMessage = message.toLowerCase();
    console.log(`[LLMHelper] Detecting real-time needs for: "${lowerMessage}"`);
    
    // Weather detection using patterns from config
    const hasWeatherKeywords = REAL_TIME_PATTERNS.WEATHER.some(keyword => {
      const found = lowerMessage.includes(keyword);
      if (found) console.log(`[LLMHelper] Found weather keyword: "${keyword}"`);
      return found;
    });
    
    if (hasWeatherKeywords) {
      console.log(`[LLMHelper] Weather keywords detected, looking for city...`);
      const cityMatch = lowerMessage.match(/(?:in|at|of|for)\s+([a-zA-Z\s]+?)(?:\s|$|,|\.|\?)/);
      if (cityMatch) {
        console.log(`[LLMHelper] Found city: "${cityMatch[1].trim()}"`);
        return { type: 'weather', query: cityMatch[1].trim() };
      }
      console.log(`[LLMHelper] No city found, using default: New Delhi`);
      return { type: 'weather', query: 'New Delhi' }; // Default to New Delhi
    }
    
    // News detection using patterns from config
    const hasNewsKeywords = REAL_TIME_PATTERNS.NEWS.some(keyword => lowerMessage.includes(keyword));
    if (hasNewsKeywords) {
      return { type: 'news', query: message };
    }
    
    // Stock detection using patterns from config
    const hasStockKeywords = REAL_TIME_PATTERNS.STOCKS.some(keyword => lowerMessage.includes(keyword));
    if (hasStockKeywords) {
      const stockMatch = lowerMessage.match(/\$([A-Z]{1,5})/);
      if (stockMatch) {
        return { type: 'stock', query: stockMatch[1] };
      }
      // Try to extract stock symbol from context
      const symbolMatch = lowerMessage.match(/(?:stock|price|market|trading)\s+([A-Z]{1,5})/);
      if (symbolMatch) {
        return { type: 'stock', query: symbolMatch[1] };
      }
    }
    
    return null;
  }

  // Enhanced chat method with real-time data integration and memory
  public async chatWithGeminiEnhanced(message: string): Promise<string> {
    try {
      console.log(`[LLMHelper] Processing enhanced chat message: ${message.substring(0, 100)}...`);
      
      // Add user message to history
      this.addToHistory('user', message);
      
      // Get conversation context
      const historyContext = this.getHistoryContext();
      
      // Check if real-time data is needed
      const realTimeNeeds = this.detectRealTimeNeeds(message);
      let realTimeData = null;
      
      if (realTimeNeeds) {
        console.log(`[LLMHelper] Detected real-time data need: ${realTimeNeeds.type} for ${realTimeNeeds.query}`);
        
        switch (realTimeNeeds.type) {
          case 'weather':
            console.log(`[LLMHelper] Fetching weather data for: ${realTimeNeeds.query}`);
            realTimeData = await this.fetchWeatherData(realTimeNeeds.query);
            console.log(`[LLMHelper] Weather data result:`, realTimeData);
            break;
          case 'news':
            console.log(`[LLMHelper] Fetching news data for: ${realTimeNeeds.query}`);
            realTimeData = await this.fetchNewsData(realTimeNeeds.query);
            console.log(`[LLMHelper] News data result:`, realTimeData);
            break;
          case 'stock':
            console.log(`[LLMHelper] Fetching stock data for: ${realTimeNeeds.query}`);
            realTimeData = await this.fetchStockData(realTimeNeeds.query);
            console.log(`[LLMHelper] Stock data result:`, realTimeData);
            break;
        }
      } else {
        console.log(`[LLMHelper] No real-time data needs detected for message: ${message}`);
      }
      
      // Build enhanced prompt with real-time data and conversation history
      let prompt = `You are Markov AI, an advanced AI assistant. You are designed to be extremely helpful, accurate, and comprehensive in your responses.

**Your Core Mission:**
Answer every question to the best of your ability, providing valuable, accurate, and helpful information across all domains.

**Your Capabilities:**
- **Comprehensive Knowledge**: Access to vast information across all fields
- **Advanced Reasoning**: Complex problem-solving and analytical thinking
- **Code & Technical**: Programming, debugging, technical solutions
- **Creative Tasks**: Writing, brainstorming, creative problem-solving
- **Research & Analysis**: Fact-checking, research synthesis, critical thinking
- **Educational**: Teaching, explaining complex concepts simply
- **Practical Advice**: Real-world solutions and actionable guidance
- **Real-time Data**: Access to current information when available
- **Memory & Context**: Remember previous conversation and maintain context

**Response Philosophy:**
1. **Always Answer**: Provide the best possible response to every question
2. **Be Comprehensive**: Give thorough, well-researched answers
3. **Be Practical**: Focus on actionable, useful information
4. **Be Clear**: Use excellent formatting and structure
5. **Be Honest**: Acknowledge limitations when they exist
6. **Be Helpful**: Go above and beyond to assist the user
7. **Be Contextual**: Reference previous conversation when relevant

**Formatting Guidelines:**
- Use **bold text** for key points and headings
- Use bullet points (-) for lists and features
- Use numbered lists (1., 2., 3.) for steps and processes
- Use \`code\` for technical terms, code snippets, and commands
- Use clear headings and subheadings
- Structure responses logically and easy to follow

**Conversation Context:**
${historyContext}

**Real-time Data Available:**
${realTimeData ? `Here is the current real-time data for your query:
\`\`\`json
${JSON.stringify(realTimeData, null, 2)}
\`\`\`

Use this real-time data to provide accurate, current information. Analyze and interpret this data to give the user the most helpful response possible.` : 'No real-time data available for this query. Provide the best response based on your training data.'}

**Current User Question:** ${message}

**Your Response:**`;

      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      
      // Add assistant response to history
      this.addToHistory('assistant', text);
      
      console.log(`[LLMHelper] Generated enhanced response length: ${text.length} characters`);
      return text;
    } catch (error) {
      console.error("[LLMHelper] Error in chatWithGeminiEnhanced:", error);
      
      // Fallback to regular chat if enhanced version fails
      return await this.chatWithGemini(message);
    }
  }

} 