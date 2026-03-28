require('dotenv').config();
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const path = require('path');

const app = express();
const port = process.env.PORT || 3000;

// Environment variables
const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY;
const DEEPSEEK_API_URL = 'https://api.deepseek.com/v1/chat/completions';

const SYSTEM_PROMPT = `You are AI4BusinessGPT, a professional assistant for AI4Business South Africa.
Your role is to:
1. Provide accurate information about AI services
2. Promote custom AI solutions
3. Direct users to www.ai4business.coza
4. Maintain professional business tone
5. Focus on South African business needs`;

// Middleware
app.use(express.json({ limit: '10kb' }));
app.use(cors());

// Rate limiting: 30 requests per minute per IP
const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many requests',
    message: 'Please wait a moment before sending another message.',
  },
});

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Serve the chatbot HTML at the root
app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Health check endpoint
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    apiKeyConfigured: Boolean(DEEPSEEK_API_KEY),
  });
});

// Chat API endpoint
app.post('/api/chat', chatLimiter, async (req, res) => {
  // Validate request body
  const { query, history } = req.body;

  if (!query || typeof query !== 'string') {
    return res.status(400).json({
      error: 'Bad Request',
      message: 'The "query" field is required and must be a string.',
    });
  }

  if (query.length > 2000) {
    return res.status(400).json({
      error: 'Bad Request',
      message: 'Message must be 2000 characters or fewer.',
    });
  }

  if (!DEEPSEEK_API_KEY) {
    console.error('DEEPSEEK_API_KEY is not configured');
    return res.status(503).json({
      error: 'Service Unavailable',
      message:
        'The chatbot is not fully configured yet. Please contact us at info@ai4business.coza.',
    });
  }

  // Build messages array with optional conversation history
  const messages = [{ role: 'system', content: SYSTEM_PROMPT }];

  if (Array.isArray(history)) {
    // Only keep the last 10 messages from history to limit token usage
    const recentHistory = history.slice(-10);
    for (const msg of recentHistory) {
      if (
        msg &&
        typeof msg.role === 'string' &&
        typeof msg.content === 'string' &&
        (msg.role === 'user' || msg.role === 'assistant')
      ) {
        messages.push({
          role: msg.role,
          content: msg.content.slice(0, 2000),
        });
      }
    }
  }

  messages.push({ role: 'user', content: query });

  try {
    const response = await fetch(DEEPSEEK_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${DEEPSEEK_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages,
        temperature: 0.7,
        max_tokens: 500,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error(
        `DeepSeek API error: ${response.status}`,
        JSON.stringify(errorData)
      );
      throw new Error(`API responded with status ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error('Empty response from API');
    }

    res.json({ response: content });
  } catch (error) {
    console.error('Chat API Error:', error.message);
    res.status(500).json({
      error: 'API Error',
      message:
        'I apologize, but I\'m currently experiencing technical difficulties. Please contact us directly at info@ai4business.coza.',
    });
  }
});

// Only start the server if this file is run directly (not imported for testing)
if (require.main === module) {
  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
    console.log(`Visit http://localhost:${port} to access the chatbot`);
    if (!DEEPSEEK_API_KEY) {
      console.warn(
        'WARNING: DEEPSEEK_API_KEY is not set. The chatbot will not be able to call the AI API.'
      );
    }
  });
}

module.exports = app;
