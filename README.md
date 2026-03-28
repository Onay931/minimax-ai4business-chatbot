# AI4BusinessGPT Chatbot

A professional AI chatbot for AI4Business South Africa, powered by DeepSeek.

## Features

- Conversational AI assistant with context-aware responses
- Local pattern matching for common queries (greetings, contact info, services)
- Conversation history support for multi-turn dialogues
- Rate limiting to prevent abuse
- Input validation and sanitization
- Health check endpoint for monitoring
- Responsive design with mobile support
- Accessible UI with ARIA attributes

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create a `.env` file from the example:

```bash
cp .env.example .env
```

3. Add your DeepSeek API key to `.env`:

```
DEEPSEEK_API_KEY=your_actual_api_key
```

4. Start the server:

```bash
npm start
```

5. Open your browser and visit `http://localhost:3000`

## Project Structure

```
.
├── server.js              # Express backend with API proxy and validation
├── public/
│   └── index.html         # Chat UI (HTML, CSS, JS)
├── test/
│   └── server.test.js     # Server tests
├── .env.example           # Environment variable template
├── koyeb.yml              # Koyeb deployment config
└── package.json
```

## API Endpoints

| Method | Path          | Description                      |
| ------ | ------------- | -------------------------------- |
| GET    | `/`           | Serves the chatbot UI            |
| GET    | `/api/health` | Health check (status, API config) |
| POST   | `/api/chat`   | Send a message to the chatbot    |

### POST /api/chat

**Request body:**

```json
{
  "query": "Tell me about your AI services",
  "history": [
    { "role": "user", "content": "Hello" },
    { "role": "assistant", "content": "Welcome!" }
  ]
}
```

- `query` (string, required): The user's message (max 2000 characters)
- `history` (array, optional): Previous conversation messages for context (last 10 used)

**Response:**

```json
{
  "response": "We offer a range of AI solutions..."
}
```

## Running Tests

```bash
npm test
```

## Deployment

The project includes a `koyeb.yml` for deployment on Koyeb. Make sure to set the `DEEPSEEK_API_KEY` environment variable in your deployment platform.

## Environment Variables

| Variable          | Required | Default | Description              |
| ----------------- | -------- | ------- | ------------------------ |
| `DEEPSEEK_API_KEY` | Yes      | -       | DeepSeek API key         |
| `PORT`            | No       | `3000`  | Server port              |
