# Working on this example

- Keep embed.html pasteable as one Webflow Code Embed. Scope styles and DOM lookups to the menu. Render catalog text with textContent. The preview server wraps the same HTML.
- Use Node.js 24 or later. Run `npm ci`, `npx playwright install chromium` and `npm run check`. Use `npm run dev` to inspect the local preview.
- Leave the default shop ID empty. Use fictional products and intercepted requests in tests. Never pay, publish, add credentials or log shop responses.
- Keep the public read uncached. Require test mode, an active matching USD shop, fixed prices and the expected hosted URLs. On failure, remove all shop links and offer retry.
- Check keyboard use, mobile layout, sold-out products and empty shops. Keep dependencies pinned and update the lockfile with npm.
