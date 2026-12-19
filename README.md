# Initra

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

There is no backend yet. The app talks to an `Api` interface (`src/api/contracts.ts`). The only implementation, `src/api/local`, stores projects, tasks and documents in `localStorage` under `initra-store` and adds a short delay to mimic a network round trip.

- Input is validated with the zod schemas in `src/api/contracts.ts`.
- Missing records reject with `NotFoundError`, and invalid input rejects with `ValidationError` (`src/api/errors.ts`).
- If stored data is unreadable, every call fails and the stored value is left untouched so it can be recovered. To start over, clear the `initra-store` key in your browser's storage.
- Storage is re-read before every call, so tabs don't erase each other's changes. If two tabs edit the same document, the last save wins.

To add a real backend, implement `Api` and swap it in `src/lib/api.ts`.

### Documents

A project's features are documents: a title and block content that saves as you type. `Document` is the general model, and `type` says which kind one is; `"feature"` is the only type so far. To add another, add it to `DOCUMENT_TYPES` in `src/api/contracts.ts`, describe it in `src/features/documents/types.ts` and create its route.

A task can be assigned to one document in its project, of any type, through its `documentId`. The document's page lists its tasks. Deleting a document keeps its tasks and unassigns them.

Content is stored as [BlockNote](https://www.blocknotejs.org/) JSON. Only `document-editor.tsx` imports BlockNote, and it loads when a document is opened.

## Project layout

- `src/api/`: the API contract and its local implementation
- `src/components/`: shared components; `ui/` holds the shadcn primitives
- `src/features/`: feature code, such as projects' queries, mutations and dialogs
- `src/hooks/`: shared hooks, including the theme store
- `src/routes/`: file-based routes; `src/routeTree.gen.ts` is generated, so don't edit it
