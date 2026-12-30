# Kindred — AI Companion

Kindred is an 18+ AI companion experience. It is designed to be transparent that companions are AI, to give users control over memory and privacy, and to keep personal conversations private.

## Stack
- Next.js App Router + TypeScript
- Supabase Auth, Postgres and Storage
- Vercel AI SDK + AI Gateway
- Vercel deployment

## Local setup
1. Use Node.js 20.9+.
2. Copy `.env.example` to `.env.local`.
3. Create a dedicated Supabase project for this app and add its URL and publishable/anon key.
4. Add an AI Gateway API key and choose a currently available chat model.
5. Run `npm install`, then `npm run dev`.

## Security principles
- Never expose the Supabase service-role key or AI provider keys to the browser.
- Enable Row Level Security on all user-owned tables.
- Treat user profile metadata as untrusted; authorization belongs in database policies.
- Users must be able to inspect, edit, export and delete stored memories.
- The product is for adults (18+) and must not impersonate a human or claim sentience.

## Status
Initial product shell. Authentication, persistence, chat generation, image generation, moderation and admin controls are added in subsequent implementation steps. Do not use real user data until those controls are in place.
