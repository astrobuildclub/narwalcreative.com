/**
 * SVG uit Sanity als data-URI, voor gebruik als CSS-masker. Een masker laadt met
 * CORS en Sanity staat alleen bekende domeinen toe: rechtstreeks laden faalt op
 * deploy previews. Asset-URL's veranderen nooit van inhoud, dus cachen kan.
 */
const cache = new Map<string, string>();

export async function svgDataUri(url: string): Promise<string | undefined> {
  const cached = cache.get(url);
  if (cached) return cached;
  if (!url.startsWith('https://cdn.sanity.io/') || !url.endsWith('.svg')) return;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(3000) });
    if (!response.ok) return;
    const svg = Buffer.from(await response.arrayBuffer()).toString('base64');
    const uri = `data:image/svg+xml;base64,${svg}`;
    cache.set(url, uri);
    return uri;
  } catch {
    // Geen logo is beter dan geen pagina
    return;
  }
}
