# GEM AI Service

A Node.js-based internal AI service responsible for handling AI-related features in the GEM Smart Guide project.

## Requirements

- Node.js
- npm

## Installation

Clone the repository and navigate to the project directory.

Install dependencies:

```bash
npm install
```

## Environment Configuration

Create a local environment file:

```bash
cp .env.example .env
```

On Windows PowerShell, use:

```powershell
Copy-Item .env.example .env
```

Configure the required environment variables in `.env`.

| Variable | Description |
|---|---|
| PORT | Server port (default: 8081) |
| INTERNAL_API_KEY | Internal authentication key (minimum 32 characters) |
| LOG_LEVEL | Logging level |
| FAKE_CHAT_DELAY_MS | Delay used by the fake chat model |
| CHAT_PROVIDER | Chat model provider (currently fake) |

Never commit the `.env` file or expose the internal API key.

## Running the Service

Start the development server:

```bash
npm run dev
```

Build the project:

```bash
npm run build
```

Start the production server:

```bash
npm start
```

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Compile TypeScript |
| `npm start` | Start production server |
| `npm test` | Run automated tests |
| `npm run typecheck` | Check TypeScript types |

## API Endpoints

| Method | Endpoint | Description | Authentication |
|---|---|---|---|
| GET | `/health` | Health check | Not required |
| GET | `/internal/info` | Service information | Required |
| POST | `/internal/chat/stream` | Stream chat responses | Required |

Internal endpoints require the `X-Internal-Key` request header.

## Chat Streaming API

Endpoint:

```text
POST /internal/chat/stream
```

Content-Type:

```text
application/json
```

Example request:

```json
{
  "persona": {
    "name": "Ramesses II",
    "systemPrompt": "You are Ramesses II, Pharaoh of Egypt."
  },
  "lang": "en",
  "messages": [
    {
      "role": "user",
      "text": "Who are you?"
    }
  ],
  "context": []
}
```

Supported languages:

- `ar`: Arabic
- `en`: English
- `fr`: French

The last message in the messages array must have the `user` role.

## Streaming Response

The chat endpoint uses Server-Sent Events (SSE).

Supported events:

- `delta`: Contains a generated text chunk.
- `done`: Indicates that generation completed successfully and includes model information and latency.
- `error`: Indicates a model generation failure.

Response content type:

```text
text/event-stream
```

## Error Handling

The service uses structured problem responses for HTTP errors.

| Status | Description |
|---|---|
| 400 | Invalid request body |
| 401 | Missing or invalid internal API key |

Model failures occurring after streaming starts are returned through an SSE `error` event.

## Testing

Run all automated tests:

```bash
npm test
```

Check TypeScript:

```bash
npm run typecheck
```

Build the service:

```bash
npm run build
```

## Project Structure

```text
ai-service/
├── contracts/
│   └── ai-service.v1.yaml
├── src/
│   ├── chat/
│   ├── routes/
│   ├── app.ts
│   ├── config.ts
│   ├── internal-key.ts
│   ├── problems.ts
│   └── server.ts
├── test/
├── .env.example
├── .gitignore
├── package.json
└── README.md
```