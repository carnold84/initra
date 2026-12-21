## Product

This is a React and TypeScript application using Vite for development and building.

## Stack

- React
- TypeScript
- Tailwind
- Zod
- Zustand
- Tanstack Query
- Tanstack Router
- Blocknote
- DnD Kit
- Vite
- Vitest

## Repository Structure

- `api/`: API definitions and configuration
- `components/`: shared interface components
  - `ui/`: generic UI components
  - `layouts/`: layout specific components
- `features/`: feature-specific interface and application logic
- `hooks/`: shared hooks and utilities
- `lib/`: reusable infrastructure and integrations
- `routes/`: route definitions and configuration
- `test/`: test utilities

## Commands

- Install: `pnpm install`
- Start development: `pnpm dev`
- Unit tests: `pnpm test`
- Type check: `pnpm typecheck`
- Lint: `pnpm lint`
- Lint:check: `pnpm lint:check`
- Production build: `pnpm build`
- Production preview: `pnpm preview`

## Architecture

- Keep route handlers thin.
- Place reusable business logic in `services/`.
- Validate external input at system boundaries.
- Reuse existing domain services before creating a parallel implementation.

## Coding Conventions

- Use TypeScript for new application code.
- Use existing error classes and response helpers.
- Do not introduce a new state-management library.
- Keep public functions documented when behavior is not obvious.
- Keep comments to a minimum. The aim is for the code to explain itself.

## Testing

- Add or update tests for changed public behavior.
- Include authorization and validation failures where relevant.
- Prefer behavior-based assertions over private implementation details.
- Use deterministic fixtures.
- Run affected tests before the full suite.
- Report any test that could not be executed.

## Security

- Never trust user IDs, roles, prices, or usage limits supplied by the client.
- Enforce resource ownership on the server.
- Do not log access tokens, API keys, payment data, or prompt content.
- Use the existing secret-management and environment-variable system.
- Do not weaken validation or authorization to make a failing test pass.

## Generated Files

Do not edit these manually:

- `src/routeTree.gen.ts`
- package-manager lockfiles unless dependencies change

Regenerate them using the documented project command.

## Git Workflow

- Do not commit, push, merge, or force-push without approval.
- Do not include unrelated formatting changes.
- Keep migrations and generated files in the same change as the code that requires them.
- Summarize user-visible behavior and validation in the pull request.

## Completion Report

After completing a task, report:

- Summary of the behavior changed
- Modified files
- Important implementation decisions
- Commands executed
- Test and build results
- Acceptance criteria status
- Assumptions
- Known limitations
- Remaining risks
