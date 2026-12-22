/**
 * Mag een zoekmachine deze host indexeren?
 *
 * Alles op *.netlify.app (productie-subdomein, staging, deploy previews) is een
 * kopie van narwalcreative.com en hoort niet in de index. De check kijkt naar de
 * host van de request, niet naar `site`: op het echte domein staat de site dus
 * vanzelf open, ook als iemand bij livegang vergeet iets om te zetten.
 */
export function isIndexableHost(hostname: string): boolean {
  return !hostname.endsWith('.netlify.app');
}
