import { marketLanguage, translator } from "./market"

// This response must work without the Store API, scripts or web fonts.
// Never include user input, URL parameters or payment credentials in its HTML.
export function storeUnavailable(request: Request, country: string, preference?: string) {
  const language = marketLanguage(country, preference)
  const t = translator(language)
  const title = t("The shop is temporarily unavailable", "Der Shop ist vorübergehend nicht erreichbar")
  const path = new URL(request.url).pathname
  const payment = /\/(checkout|order)(\/|$)/.test(path)
  const detail = payment
    ? t("If you have already paid, please do not pay again. Keep your payment reference and check your confirmation email.",
        "Falls du schon bezahlt hast, zahle bitte nicht erneut. Bewahre deine Zahlungsreferenz auf und prüfe dein E-Mail-Postfach.")
    : t("Please try again in a few minutes.", "Bitte versuche es in ein paar Minuten erneut.")
  const asPage = request.method === "GET" && request.headers.get("accept")?.includes("text/html") && !request.headers.has("rsc")
  const content = asPage ? `<!doctype html><html lang="${language}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · AREVÉ</title>
<style>
body{margin:0;background:#f2ede3;color:#252522;display:grid;min-height:100vh;min-height:100svh;place-items:center}
main{width:min(36rem,86vw);padding:3rem 0;text-align:center;font:1rem/1.65 system-ui,sans-serif}
img{width:9rem;height:auto}h1{font:400 clamp(2rem,5vw,3rem)/1.14 Georgia,serif;text-wrap:balance;overflow-wrap:anywhere}
p{max-width:29rem;margin:0 auto 2rem;color:#5f4939}
a{display:inline-block;background:#252522;color:#f2ede3;padding:.85rem 1.6rem;text-decoration:none}
a:focus-visible{outline:3px solid #5f4939;outline-offset:5px}
</style></head>
<body><main><img src="/brand/wordmark-charcoal.svg" width="722" height="198" alt="AREVÉ">
<h1>${title}</h1><p>${detail}</p>
<a href="${payment ? (country === "de" ? "/de" : "/ng") : ""}">${payment ? t("Return to the shop", "Zurück zum Shop") : t("Try again", "Erneut versuchen")}</a>
</main></body></html>` : `${title}. ${detail}`
  return new Response(content, {
    status: 503,
    headers: {
      "Retry-After": "30", "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer",
      "X-Robots-Tag": "noindex, nofollow", "Content-Language": language,
      "Content-Type": (asPage ? "text/html" : "text/plain") + "; charset=utf-8",
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
    },
  })
}
