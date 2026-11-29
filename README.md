# Bernard McWeeney

The personal site at [bernardmcweeney.com](https://bernardmcweeney.com/) uses Astro and EmDash on Cloudflare Workers. EmDash stores content in D1 and media in R2.

## Edit the site

- Open `/_emdash/admin` and sign in with your passkey or choose **Sign in with email**. Use **Settings → Security** to register a passkey for the domain you sign in on.
- Use **Pages** for the home introduction and About page, **Projects** for the portfolio, and **Posts** for the blog.
- For on-page editing, sign in and then open the public page on the same hostname. Select **Edit** in the floating toolbar and click a supported field. Use **Publish** to make your draft changes public.
- Use **Media** to upload and replace images, and **Menus** to manage the main navigation.
- Use **Registry** to browse and install sandboxed plugins, and **Plugins** to manage installed plugins.

The original post URLs, project URLs, tags, and RSS feed are preserved. Astro components define the page layouts.

## Local development

Use Node 22.23.4 or newer and the pnpm version in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open `http://localhost:4321/_emdash/admin` and follow the setup wizard. Include the bundled content to load the migrated portfolio and posts into your local D1 database. EmDash applies the seed to a fresh database. Edits to a deployed site are stored in the CMS and survive redeployments.

## Deploy

```sh
pnpm exec wrangler login
pnpm typecheck
pnpm deploy
```

The Cloudflare Worker, D1 database, KV session namespace, R2 bucket, and Email Sending binding are configured in `wrangler.jsonc`. EmDash sends sign-in links and invitations through Cloudflare Email Sending.
