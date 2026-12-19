# ISO

ISO's interface is hosted on GitHub Pages.

## Current architecture
- **GitHub Pages:** hosts the application interface.
- **Phone:** intended to run ISO's AI runtime locally when launched.
- **No hosted AI backend:** the previous Cloudflare Worker, Workers AI, and D1 integration have been removed from this repository.

## Development status
The current page is an interface shell. The on-device AI runtime, local conversation storage, and local memory system still need to be built and connected. Sending messages is intentionally disabled until that runtime exists.

## Design direction
ISO will use an existing model/runtime running on the phone, with a learning and memory system developed as part of this project. No Cloudflare services are required by the repository.
