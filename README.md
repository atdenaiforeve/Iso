# ISO

An experimental conversational AI with an in-browser chat interface and editable long-term memory.

## Stack
- Cloudflare Worker: chat API and web interface
- Workers AI: `@cf/qwen/qwen3.8-27b`
- D1: conversation history and long-term memory

## Learning
ISO has six memory categories: `fact`, `behaviour`, `principle`, `correction`, `experience`, and `preference`.

Automatically extracted memories start as tentative. Explicitly taught memories are approved. The interface lets the user approve, reject, and delete memories. Behaviour patterns are possibilities, not certainties. The memory extractor is instructed not to store sensitive personal details automatically.

## Knowledge limitation
A pretrained model cannot have its training knowledge erased. Prompts and memory can constrain what it relies on, but cannot guarantee a truly blank starting brain.

## Deployment
The Worker is named `iso`. Its root route serves the chat interface. Add a Worker secret named `ISO_ACCESS_KEY` before using chat, teaching, or memory endpoints. The UI asks for this key and keeps it in the current browser tab only.

## API
All endpoints except `GET /health` and `GET /` require `Authorization: Bearer <ISO_ACCESS_KEY>`.

- `GET /health`
- `GET /` — chat interface
- `POST /chat` — JSON: `{"message":"Hello","sessionId":"default"}`
- `POST /teach` — JSON: `{"type":"behaviour","content":"A behaviour pattern can have several explanations."}`
- `GET /memories`
- `POST /memories/:id/review` — JSON: `{"status":"approved"}`
- `DELETE /memories/:id`

Conversation messages are stored in D1 to provide continuity.