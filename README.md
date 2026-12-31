# Webflow shopping cart embed for sellers using Stripe

Put a product menu on your Webflow site with one [Code Embed](embed.html). Buyers can hide sold-out items, open a product and return to their cart. Flint Pay hosts the product pages, cart and checkout.

If you already sell through Stripe, keep those payment links in place while you try the menu. It reads a separate Flint catalog and makes no calls to Stripe. It doesn't sync Webflow Ecommerce products or carts.

[Sign up for Flint Pay](https://app.withflintpay.com/sign-up?ref=github-webflow-ecommerce) · [Shop setup](https://developers.withflintpay.com/docs/guides/shops?ref=github-webflow-ecommerce#create-a-shop-in-the-dashboard) · [All examples](https://github.com/flint-pay/examples)

![Webflow bakery menu with prices, a sold-out cardamom bun, a stock filter and a View cart button](docs/preview.png)

## Add the menu in Webflow

1. Use a project that supports custom code. In the Designer, add one **Code Embed** element outside any link or form.
2. Paste all of [embed.html](embed.html), including the styles and script. Save and close the embed. Leave `shopId` empty for the fictional Flour & Salt bakery. Use one copy per page because the script looks up the `flint-menu` ID.
3. Open Preview with custom code enabled. Toggle **Hide sold-out items** to hide the cardamom bun. Select a product or **View cart** to preview the destination without leaving the page.

The Designer may show a script placeholder. Use the local preview if your project doesn't run scripts in Preview. The embed has no package dependencies. Change `--ink`, `--accent` and `--paper` at the top of the file to match your site.

## Try it locally

Use Node.js 24 or later and npm. In the repository root, run

```sh
npm ci
npm run dev
```

Open [the local menu](http://127.0.0.1:4174). Restart the command after editing `embed.html`. The sample makes no shop requests and needs no account or key.

## Link a Flint sandbox

1. In a [Flint sandbox](https://developers.withflintpay.com/docs/guides/sandboxes?ref=github-webflow-ecommerce), create an active USD shop with a few fixed-price products. For physical goods, configure a location, inventory and delivery. Include an out-of-stock item with backorders off to test the filter.
2. Copy the public **Shop ID** from **Shops** into the empty quotes in `const shopId = ""` in the embed. Never paste an API key.
3. Reload Preview and look for **Test shop**. Open an available product and verify its price. **View cart** opens the same shop's hosted cart. If Webflow blocks the link inside Preview, open it in a new tab.

The embed [reads the public shop](https://developers.withflintpay.com/docs/guides/shops?ref=github-webflow-ecommerce#read-the-shop) on load. It reserves no inventory. Flint checks stock again at checkout and handles product options, shipping and gift cards. A missing or live `Flint-Mode` header, inactive shop, unexpected checkout address, variable price or sale price hides all shop links. Check your shop settings and select **Try again**.

Only test shops are supported. Before your first live Flint payment, you can [connect an eligible US Stripe account](https://developers.withflintpay.com/docs/guides/migrating-from-stripe?ref=github-webflow-ecommerce#keep-your-stripe-account). [Flint fees](https://withflintpay.com/pricing?ref=github-webflow-ecommerce#own-stripe) apply in addition to Stripe fees. Review [going live](https://developers.withflintpay.com/docs/guides/going-live?ref=github-webflow-ecommerce) separately.

## Check your changes

After `npm ci`, install the test browser once and run the checks.

```sh
npx playwright install chromium
npm run check
```

Chromium runs the actual embed with intercepted requests. Tests cover the filter, keyboard access, mobile width, hosted URLs, rejected responses and retry. They run outside Webflow.

## More examples

Try the [Framer component](https://github.com/flint-pay/framer-ecommerce), [Lovable shop](https://github.com/flint-pay/lovable-ecommerce-starter) or [Next.js starter with a cart on your site](https://github.com/flint-pay/nextjs-ecommerce-starter).

[MIT license](LICENSE)
