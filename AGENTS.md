# Jomrers PC

- Use the project skills: [Vercel React Best Practices](.agents/skills/vercel-react-best-practices/SKILL.md) for React and performance, and [shadcn](.agents/skills/shadcn/SKILL.md) for UI.
- Keep sales, invoices, and authentication in their feature folders. Use strict TypeScript, focused components, and shared functions for business rules. Store money as integer USD cents.
- Keep the invoice’s customer-facing fields separate from private costs. Authorize every data request on the server and scope queries to the owner.
- Keep `.env*` and `.dev.vars*` credentials out of Git, logs, and the client bundle. `.env.example` contains placeholders only.
- Run `yarn test` and `yarn build` before deploying. Read `README.md` for Cloudflare and Neon setup.
