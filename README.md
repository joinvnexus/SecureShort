## Secure URL shortener (Vercel autoscaling)

### What you get
- **Fast redirects** at `/:code` running on the **Edge runtime** (elastic scaling).
- **Admin UI** at `/admin` (password login with HttpOnly signed cookie).
- **Create/disable APIs** under `/api/links` (admin cookie or optional Bearer token).
- **KV-backed rate limits** for create + optional redirect throttling.
- **Safe destination URL validation** (http/https only; blocks localhost/private IP literals).

### Local dev
1. Copy envs:

```bash
cp .env.example .env.local
```

2. Fill in Redis env vars (Vercel KV or Upstash) and set:
   - `ADMIN_UI_PASSWORD`
   - `ADMIN_COOKIE_SECRET`

3. Run:

```bash
npm run dev
```

Then open:
- `/admin` to log in and create links
- `/:code` to test redirects

### Deploy to Vercel
1. Create a new Vercel project from this folder.
2. Add a Redis integration (Upstash) or Vercel KV equivalent, then set env vars:
   - `KV_REST_API_URL` + `KV_REST_API_TOKEN` **or** `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`
3. Set admin secrets:
   - `ADMIN_UI_PASSWORD`
   - `ADMIN_COOKIE_SECRET` (generate a long random string)
4. (Optional) Enable Turnstile:
   - `TURNSTILE_SECRET_KEY`
5. Deploy. Vercel will autoscale Edge redirects and serverless APIs automatically.

### API quick reference
- `POST /api/links` create
  - Body: `{ url, code?, expiresAt?, maxClicks?, turnstileToken? }`
- `PATCH /api/links/:code` disable
  - Body: `{ disabled: true }`
- Admin auth:
  - Browser: login at `/admin` (cookie-based)
  - Script: `Authorization: Bearer $ADMIN_TOKEN` (optional)

### Load test (quick)
Run the app (`npm run dev`) and then:

```bash
npm run loadtest -- http://localhost:3000 /healthz
```

To test redirects, pass a real short code:

```bash
npm run loadtest -- http://localhost:3000 /Ab12CdEf
```

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
