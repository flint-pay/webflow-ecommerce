import { readFileSync } from "node:fs"
import { createServer } from "node:http"
import { pathToFileURL } from "node:url"

const embed = readFileSync(new URL("./embed.html", import.meta.url), "utf8")

export function preview(markup = embed) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Webflow shop preview</title>
    <style>
      body { margin: 0; background: #fffaf0; }
      main { max-width: 920px; margin: auto; padding: clamp(18px, 5vw, 68px); }
    </style>
  </head>
  <body><main>${markup}</main></body>
</html>`
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = createServer((request, response) => {
    if (request.url !== "/") return response.writeHead(404).end()
    response.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" })
    response.end(preview())
  })
  server.listen(4174, "127.0.0.1", () => console.log("Open http://127.0.0.1:4174"))
}
