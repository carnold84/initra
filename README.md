# Planning App

A React and TypeScript app for organizing work into projects. It is built with Vite, TanStack Router, TanStack Query, Base UI (via shadcn) and Tailwind CSS.

## Getting started

```sh
pnpm install
pnpm dev
```

## Scripts

| Script            | What it does                                |
| ----------------- | ------------------------------------------- |
| `pnpm dev`        | Start the development server                |
| `pnpm build`      | Typecheck and build for production          |
| `pnpm preview`    | Serve the production build                  |
| `pnpm typecheck`  | Run the TypeScript compiler                 |
| `pnpm lint`       | Check formatting and lint rules (read-only) |
| `pnpm lint:fix`   | Apply safe formatting and lint fixes        |
| `pnpm test`       | Run the unit tests once                     |
| `pnpm test:watch` | Run the unit tests in watch mode            |

## Data

There is no backend yet. The app talks to an `Api` interface (`src/api/contracts.ts`). The only implementation, `src/api/local`, stores projects in `localStorage` under `planning-app-store` and adds a short delay to mimic a network round trip.

- Input is validated with the zod schemas in `src/api/contracts.ts`.
- Missing projects reject with `NotFoundError`, and invalid input rejects with `ValidationError` (`src/api/errors.ts`).
- If stored data is unreadable, every call fails and the stored value is left untouched so it can be recovered. To start over, clear the `planning-app-store` key in your browser's storage.

To add a real backend, implement `Api` and swap it in `src/lib/api.ts`.

## Project layout

- `src/api/`: the API contract and its local implementation
- `src/components/`: shared components; `ui/` holds the shadcn primitives
- `src/features/`: feature code, such as projects' queries, mutations and dialogs
- `src/hooks/`: shared hooks, including the theme store
- `src/routes/`: file-based routes; `src/routeTree.gen.ts` is generated, so don't edit it
