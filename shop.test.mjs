import assert from "node:assert/strict"
import { after, before, test } from "node:test"
import { chromium } from "playwright"
import { readFileSync } from "node:fs"
import { preview } from "./preview.mjs"

// Synthetic IDs and in-memory responses only. Every browser request is intercepted.
const shopId = "shop_" + "0".repeat(26)
const shopUrl = "https://checkout.withflintpay.com/shop/" + shopId
const namedUrl = "https://checkout.withflintpay.com/shop/moonrise-bakery"
const endpoint = "https://api.withflintpay.com/v1/shops/" + shopId + "/public"
const origin = "http://store.test"
const shop = { shop_id: shopId, name: "Sample shop", status: "active", currency: "USD", url: shopUrl }
function product(n, name, amount) {
  const money = { amount, currency: "USD" }
  return {
    shop_listing_id: "shl_" + String(n).padStart(26, "0"), name, is_sold_out: false,
    price_range: { min_unit_price_money: money, max_unit_price_money: money },
  }
}
const mug = product(1, "Travel mug", 2400)
const gift = product(2, "Gift card", 1000)
const listings = [mug, gift]

function app(id) {
  const embed = readFileSync(new URL("./embed.html", import.meta.url), "utf8")
  const body = preview(embed.replace(/const shopId = "[^"]*"/, "const shopId = " + JSON.stringify(id)))
  return new Map([["/", { contentType: "text/html", body }]])
}

let browser, sampleApp, sandboxApp
before(async () => {
  sampleApp = await app("")
  sandboxApp = await app(shopId)
  browser = await chromium.launch()
})
after(async () => { await browser?.close() })

async function open(t, reply) {
  const page = await browser.newPage({ serviceWorkers: "block" })
  page.setDefaultTimeout(5000)
  const errors = []
  const requests = []
  t.after(async () => {
    await page.close()
    assert.deepEqual(errors, [])
  })
  page.on("pageerror", error => errors.push(error.message))
  const files = reply ? sandboxApp : sampleApp
  await page.route("**/*", route => {
    const request = route.request()
    const url = new URL(request.url())
    if (url.origin === origin && files.has(url.pathname)) return route.fulfill(files.get(url.pathname))
    if (reply && request.url() === endpoint && request.method() === "GET") {
      const { mode = "test", status = 200, data = { shop, listings }, offline } = reply(requests.length)
      requests.push(request)
      if (offline) return route.abort()
      return route.fulfill({
        status, json: { data }, headers: {
          "Access-Control-Allow-Origin": origin, "Access-Control-Expose-Headers": "Flint-Mode",
          ...(mode === null ? {} : { "Flint-Mode": mode }),
        },
      })
    }
    errors.push("Unexpected request to " + url.origin)
    return route.abort()
  })
  await page.goto(origin)
  return { page, requests }
}

test("the local preview works without a shop, credentials or outside requests", async t => {
  const { page } = await open(t)
  await page.getByText("Local preview").waitFor()
  assert.equal(await page.getByRole("link").count(), 0)
  await page.keyboard.press("Tab")
  assert.match(await page.locator(":focus").innerText(), /View cart/)
  await page.setViewportSize({ width: 360, height: 800 })
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 360)
  await page.getByRole("button", { name: /Country sourdough/ }).click()
  await page.getByRole("dialog").getByText(/Country sourdough opens/).waitFor()
  await page.keyboard.press("Escape")
  await page.getByRole("checkbox").check()
  assert.equal(await page.getByText("Cardamom bun").count(), 0)
  await page.getByRole("checkbox").uncheck()
  assert.equal(await page.getByText("Cardamom bun").count(), 1)
  await page.getByRole("button", { name: "View cart" }).click()
  await page.getByRole("dialog").getByText(/View cart opens/).waitFor()
  await page.getByRole("button", { name: "Close" }).click()
})

test("a test shop has two distinct hosted products and a cart", async t => {
  const { page, requests } = await open(t, () => ({}))
  await page.getByText("Travel mug", { exact: true }).waitFor()
  assert.equal(requests.length, 1)
  assert.equal(await page.getByText("$24.00", { exact: true }).count(), 1)
  assert.equal(await page.getByText("$10.00", { exact: true }).count(), 1)
  const links = await page.locator("a").evaluateAll(nodes => nodes.map(a => [a.href, a.target]))
  assert.deepEqual(links, [
    [shopUrl + "/cart", "_top"],
    [shopUrl + "/p/" + mug.shop_listing_id, "_top"],
    [shopUrl + "/p/" + gift.shop_listing_id, "_top"],
  ])
})

test("reloading removes a sold-out link and keeps names as text", async t => {
  const changed = [{ ...mug, is_sold_out: true }, {
    ...gift, name: "<em>Gift card</em>", inventory_availability: { status: "backorder" },
  }]
  const { page } = await open(t, n => n === 0 ? {} : { data: { shop, listings: changed } })
  await page.getByText("Travel mug", { exact: true }).waitFor()
  await page.reload()
  await page.getByText("Sold out", { exact: true }).waitFor()
  assert.equal(await page.getByText("<em>Gift card</em>", { exact: true }).count(), 1)
  assert.equal(await page.getByText(/backorder/i).count(), 1)
  assert.equal(await page.locator("a").count(), 2)
  assert.equal(await page.locator('a[href$="' + mug.shop_listing_id + '"]').count(), 0)
})

test("links use the shop's own address, by ID or by name, on any https hostname", async t => {
  const urls = [namedUrl, "https://shop.example.com/shop/moonrise-bakery", "https://shop.example.com/shop/" + shopId]
  const { page } = await open(t, n => ({ data: { shop: { ...shop, url: urls[n] }, listings } }))
  for (const [n, url] of urls.entries()) {
    if (n > 0) await page.reload()
    await page.getByText("Travel mug", { exact: true }).waitFor()
    assert.deepEqual(await page.locator("a").evaluateAll(nodes => nodes.map(a => a.href)), [
      url + "/cart", url + "/p/" + mug.shop_listing_id, url + "/p/" + gift.shop_listing_id,
    ])
  }
})

test("an empty shop offers no links", async t => {
  const { page } = await open(t, () => ({ data: { shop: { ...shop, currency: null }, listings: [] } }))
  await page.getByText(/No products available/).waitFor()
  assert.equal(await page.locator("a").count(), 0)
})

test("each rejected response hides all links and retry can recover", async t => {
  const failures = [
    { mode: "live" }, { mode: null }, { offline: true }, { status: 503 },
    { data: { shop: { ...shop, status: "inactive" }, listings } },
    { data: { shop: { ...shop, currency: "EUR" }, listings } },
    { data: { shop: { ...shop, currency: null }, listings } },
    { data: { shop: { ...shop, shop_id: "another" }, listings } },
    { data: { shop: { ...shop, url: "https://example.invalid" }, listings } },
    { data: { shop: { ...shop, shop_id: "another", url: namedUrl }, listings } },
    ...[
      namedUrl + "/cart", namedUrl + "/", namedUrl + "?a=1", namedUrl + "#a", namedUrl.replace("https:", "http:"),
      namedUrl.replace(".com/", ".com:8443/"), namedUrl.replace("https://", "https://user@"),
      namedUrl.replace("moonrise-bakery", "ab"), namedUrl.replace("moonrise-bakery", "Moonrise"), shopUrl.replace(/0$/, "1"),
    ].map(url => ({ data: { shop: { ...shop, url }, listings } })),
    { data: { shop, listings: [{ ...mug, shop_listing_id: "../other" }] } },
    { data: { shop, listings: [{ ...mug, sale_price_range: mug.price_range }] } },
    { data: { shop, listings: [{ ...mug, is_sold_out: undefined }] } },
    { data: { shop, listings: [{ ...mug, price_range: {
      ...mug.price_range, max_unit_price_money: { amount: 3000, currency: "USD" },
    } }] } },
  ]
  const { page, requests } = await open(t, n => failures[n] ?? {})
  for (const _ of failures) {
    await page.getByRole("alert").waitFor()
    assert.equal(await page.locator("a").count(), 0)
    assert.equal(await page.getByText("Local preview").count(), 0)
    await page.getByRole("button", { name: "Try again" }).click()
  }
  await page.getByText("Travel mug", { exact: true }).waitFor()
  assert.equal(requests.length, failures.length + 1)
  assert.equal(await page.locator("a").count(), 3)
})
