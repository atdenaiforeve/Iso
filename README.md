# ISO

An experimental conversational AI with editable long-term memory and learning from ordinary conversation.

## Stack
- Cloudflare Worker: chat API
- Workers AI: `@cf/qwen/qwen3.8-27b`
- D1: conversation history and memory

## Memory categories
`fact`, `behaviour`, `principle`, `correction`, `experience`, `preference`.

Automatically extracted memories are tentative; explicitly taught memories are approved. Behaviour patterns are treated as possibilities, not certainties. The memory extractor is instructed not to store sensitive personal details automatically.

## Important limitation
A pretrained model cannot have its training knowledge erased. Prompts and memory can constrain what it relies on, but cannot guarantee a truly blank starting brain.

## API
All endpoints except `GET /health` require `Authorization: Bearer <ISO_ACCESS_KEY>`.
- `GET /health`
- `POST /chat` with `{\"message\":\"Hello\",\"sessionId\":\"default\"}`
- `POST /teach` with `{\"type\":\"behaviour\",\"content\":\"A behaviour pattern can have several explanations.\"}`
- `GET /memories`

The API remains locked until `ISO_ACCESS_KEY` is configured.