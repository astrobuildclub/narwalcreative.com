/** YouTube- of Vimeo-video uit geplakte embedcode of een gewone URL. Al het andere: undefined. */
export type VideoEmbed = {
  service: 'youtube' | 'vimeo';
  id: string;
  /** Vimeo: sleutel van een niet-openbare (unlisted) video. */
  hash?: string;
};

const YOUTUBE_HOSTS = [
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
];

function parseUrl(value: string): VideoEmbed | undefined {
  let url: URL;
  try {
    url = new URL(value.startsWith('//') ? `https:${value}` : value);
  } catch {
    return undefined;
  }
  const { hostname, pathname, searchParams } = url;

  if (hostname === 'youtu.be' || YOUTUBE_HOSTS.includes(hostname)) {
    const id =
      hostname === 'youtu.be'
        ? pathname.slice(1)
        : pathname === '/watch'
          ? searchParams.get('v')
          : pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1];
    return id && /^[\w-]{11}$/.test(id) ? { service: 'youtube', id } : undefined;
  }

  const vimeo =
    hostname === 'player.vimeo.com'
      ? pathname.match(/^\/video\/(\d{1,12})\/?$/)
      : hostname === 'vimeo.com' || hostname === 'www.vimeo.com'
        ? pathname.match(/^\/(\d{1,12})(?:\/([a-z0-9]+))?\/?$/i)
        : null;
  if (!vimeo) return undefined;
  const hash = vimeo[2] ?? searchParams.get('h') ?? '';
  return {
    service: 'vimeo',
    id: vimeo[1],
    ...(/^[a-z0-9]+$/i.test(hash) && { hash }),
  };
}

export function parseEmbed(code?: string | null): VideoEmbed | undefined {
  const urls = (code ?? '')
    .replaceAll('&amp;', '&')
    .match(/(?:https?:)?\/\/[^\s"'<>]+/g);
  for (const url of urls ?? []) {
    const video = parseUrl(url);
    if (video) return video;
  }
  return undefined;
}

/** Verhouding uit width/height van de code, anders uit het Studio-veld ("16/9"), anders 16/9. */
export function embedRatio(code?: string, ratio?: string): string {
  const width = Number(code?.match(/\bwidth="(\d+)"/)?.[1]);
  const height = Number(code?.match(/\bheight="(\d+)"/)?.[1]);
  if (width && height) return `${width} / ${height}`;
  const parts = ratio?.match(/^\s*(\d+)\s*[/:]\s*(\d+)\s*$/);
  return parts && Number(parts[2]) ? `${parts[1]} / ${parts[2]}` : '16 / 9';
}
