# ISO

ISO's application is hosted on **GitHub Pages**. Cloudflare provides the AI brain and backend API only.

## Architecture
- **GitHub Pages:** hosts the ISO web application and user interface.
- **Cloudflare Worker:** API endpoints for chat, teaching, and memory; connects to Workers AI.
- **Cloudflare Workers AI:** model `@cf/qwen/qwen3.8-27b`.
- **Cloudflare D1:** stores conversation history and editable long-term memories.

The GitHub Pages frontend calls the Cloudflare Worker at `https://iso.pagey101212.workers.dev`. The Worker API allows cross-origin requests from the Pages frontend.

## Learning
ISO has six memory categories: `fact`, `behaviour`, `principle`, `correction`, `experience`, and `preference`.

Automatically extracted memories start as tentative. Explicitly taught memories are approved. The interface lets the user approve, reject, and delete memories. Behaviour patterns are possibilities, not certainties. The memory extractor is instructed not to store sensitive personal details automatically.

## Knowledge limitation
A pretrained model cannot have its training knowledge erased. Prompts and memory can constrain what it relies on, but cannot guarantee a truly blank starting brain.

## Deployment
GitHub Pages must be enabled for this repository with the publishing source set to the `main` branch and `/(root)` folder. The root `index.html` is the application.

Cloudflare Worker name: `iso`. Configure the `ISO_ACCESS_KEY` Worker secret and D1/AI bindings there. The GitHub Pages frontend asks for the key and keeps it only in the current browser tab.

## API
The frontend sends authenticated requests to the Cloudflare Worker:
- `GET /health`
- `GET /memories`
- `POST /chat`
- `POST /teach`
- `POST /memories/:id/review`
- `DELETE /memories/:id`

Conversation messages and long-term memories remain stored in Cloudflare D1.
