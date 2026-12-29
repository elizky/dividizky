# Dividizky

Split shared expenses. Add who paid and how much; Dividizky tells you who pays whom.

Production: [https://dividizky.izky.dev](https://dividizky.izky.dev)

No database, no login. Calculation runs in the browser.

## Node

Use Node **26.x** (same as the Vercel project `dividizky`). See `.nvmrc` and `package.json` `engines`.

```bash
nvm use
npm ci
```

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Next.js dev server |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest |
| `npm run build` | Production build |
| `npm start` | Serve the production build |

## Stack

Next.js 16, React 19, Tailwind 4, next-intl 4 (ES / EN).

## License

Private project by [Izky](https://izky.dev).
