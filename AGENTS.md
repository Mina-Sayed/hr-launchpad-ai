# Repository Guidelines

## Project Structure & Module Organization
- `src/main.tsx` bootstraps `App` with `AuthProvider` and `ErrorBoundary`.
- `src/App.tsx` defines app routing with `react-router-dom`.
- `src/pages/` contains route-level screens; `src/components/` holds reusable UI/layout sections.
- `src/components/ui/` contains shadcn-style primitives; keep app-specific composition outside this folder.
- `src/lib/api/` contains domain API helpers (`jobs`, `candidates`, `invites`, etc.).
- `src/test/` contains Vitest setup and tests.
- `supabase/functions/` contains Edge Functions; `supabase/migrations/` stores SQL migrations.

## Build, Test, and Development Commands
- `npm ci`: install exact dependencies from `package-lock.json`.
- `npm run dev`: start Vite dev server.
- `npm run build`: produce production output in `dist/`.
- `npm run preview`: run a local server for the built app.
- `npm run lint`: run ESLint checks.
- `npm run test`: run Vitest once.
- `npm run test:watch`: run Vitest in watch mode.
- `npm run typecheck`: run TypeScript checks with no emit.

## Coding Style & Naming Conventions
- Use TypeScript + React function components; follow existing 2-space indentation, semicolons, and double quotes.
- Use `PascalCase` for component files (`Dashboard.tsx`, `ProtectedRoute.tsx`).
- Use `camelCase` for functions/variables; hooks should start with `use`.
- Keep route logic in `src/pages/`, shared UI in `src/components/`, and API/data access in `src/lib/api/`.
- Run `npm run lint` before opening a PR.

## Testing Guidelines
- Testing stack: Vitest + Testing Library (`jsdom`, configured in `vitest.config.ts` and `src/test/setup.ts`).
- Test files must match `src/**/*.{test,spec}.{ts,tsx}`.
- Prefer behavior-focused tests for API modules and auth-protected routes (see `src/test/jobs.api.test.ts`).
- Validate critical paths when changing auth, routing, or Supabase interactions.

## Commit & Pull Request Guidelines
- Use short imperative commit messages, consistent with history (for example, `Fix missing route imports`).
- PRs should include a clear summary, linked issue (if available), and screenshots for UI changes.
- Before requesting review, run: `npm run lint && npm run test && npm run typecheck && npm run build`.

## Security & Configuration Tips
- Copy `.env.example` to `.env`; never commit secrets.
- Required variables include `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `GEMINI_API_KEY`.
- Treat `supabase/functions/` as privileged server-side code and enforce auth checks in function handlers.
