# Zero Day

Luxury AI assistant site on Google Gemini. Design built with the `design-taste-frontend` skill (taste-skill 2.5.1).

## Run
1. `cp .env.example .env` and put your Gemini key in it (get one at https://aistudio.google.com/apikey).
2. `node server.mjs` (Node 22+, no packages).
3. Open http://localhost:3000

The key stays in `.env` on the server. The browser only calls `/api/chat`.
Never commit `.env`. Deploy `server.mjs` to any Node host (Render, Railway, Fly) and set GEMINI_API_KEY there.
