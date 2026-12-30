# Kindred — AI Companion

Kindred is an 18+ AI companion experience. It is designed to be transparent that companions are AI, to give users control over memory and privacy, and to keep personal conversations private.

## Stack
- Next.js App Router + TypeScript
- Supabase Auth, Postgres and Storage
- Vercel AI SDK + AI Gateway
- Vercel deployment

## Local setup
1. Use the Node.js version required by the installed Next.js and AI SDK packages (check their `engines` fields).
2. Copy `.env.example` to `.env.local`.
3. Create a dedicated Supabase project for this app and add its URL and publishable/anon key.
4. Set `AI_GATEWAY_MODEL` to a model ID from `https://ai-gateway.vercel.sh/v1/models`. Vercel deployments can authenticate with Vercel OIDC; local development uses `AI_GATEWAY_API_KEY` in `.env.local`.
5. Run `npm install`, then `npm run dev`.

## Security principles
- Never expose the Supabase service-role key or AI provider keys to the browser.
- Enable Row Level Security on all user-owned tables.
- Treat user profile metadata as untrusted; authorization belongs in database policies.
- Users must be able to inspect, edit, export and delete stored memories.
- The product is for adults (18+) and must not impersonate a human or claim sentience.

## Status
Authentication, owner-scoped companion profiles, private conversation persistence, optional AI Gateway chat generation, and user-managed memories are implemented. AI replies remain disabled by default. Enable them only after the safety moderation workflow is ready, then configure `AI_CHAT_ENABLED=true`, `AI_GATEWAY_MODEL`, and gateway authentication. Image generation, full moderation workflows, export/delete controls and admin security tools are still in progress. Review the safety and privacy status before inviting real users.
