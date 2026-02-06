# HR Launchpad AI

HR Launchpad AI is a Vite + React + TypeScript app for AI-assisted hiring workflows. The UI is built with Tailwind CSS and shadcn-ui components, and the client integrates with Supabase for auth and data.

## Getting Started
1. Install dependencies (npm is the standard here; keep `package-lock.json`):
   ```sh
   npm ci
   ```
2. Create a local env file:
   ```sh
   cp .env.example .env
   ```
3. Fill in the required Supabase values, then start the dev server:
   ```sh
   npm run dev
   ```

### Environment Variables
| Variable | Description |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon key (JWT-looking string; required for Edge Functions auth) |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Fallback Supabase public key (use only if `VITE_SUPABASE_ANON_KEY` is not set) |
| `GEMINI_API_KEY` | Google AI Studio API key (used by Edge Functions for resume analysis and interview questions) |

## Project Structure
- `src/` app source (entry points: `src/main.tsx`, `src/App.tsx`)
- `src/components/` shared UI components
- `src/pages/` route-level screens
- `src/hooks/`, `src/contexts/`, `src/lib/` shared logic and utilities
- `src/test/` Vitest setup and tests
- `public/` static assets
- `supabase/` schema/migrations and config

## Scripts
- `npm run dev` start local dev server
- `npm run build` production build
- `npm run preview` preview production build
- `npm run lint` ESLint checks
- `npm run test` run Vitest once
- `npm run test:watch` run Vitest in watch mode
- `npm run typecheck` run `tsc` without emitting

## Code Style
- TypeScript + React with Tailwind utility classes in JSX.
- Naming: `PascalCase` for components, `camelCase` for functions/variables.
- ESLint is the formatter of record (no Prettier in this repo).

## CI
GitHub Actions runs `npm run lint`, `npm run test`, `npm run typecheck`, and `npm run build` on PRs and pushes to `main`.
