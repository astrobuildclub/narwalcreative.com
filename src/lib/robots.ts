// Crawlers die content verzamelen om modellen te trainen. Zoek- en
// ophaalcrawlers (OAI-SearchBot, Claude-SearchBot, PerplexityBot, …) horen hier
// niet bij: zonder die crawlers verdwijnt de site uit AI-antwoorden.
// Lijst uit ~/Code/_standards/SEO.md §5; eens per halfjaar controleren.
const TRAINING_BOTS = [
  'GPTBot',
  'ClaudeBot',
  'Google-Extended',
  'Applebot-Extended',
  'CCBot',
  'meta-externalagent',
];

/** Alleen een expliciete `false` blokkeert training; leeg telt als toegestaan. */
export function buildRobotsTxt(
  allowAiTraining: boolean | null | undefined,
  sitemapUrl: string,
): string {
  const lines = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
  ];

  if (allowAiTraining === false) {
    for (const bot of TRAINING_BOTS) {
      lines.push('', `User-agent: ${bot}`, 'Disallow: /');
    }
  }

  lines.push('', `Sitemap: ${sitemapUrl}`, '');
  return lines.join('\n');
}
