// Titel, beschrijving, deelafbeelding en JSON-LD. Zie ~/Code/_standards/SEO.md.
// Fallbacks per veld: SEO-velden van het document → inhoud van het document →
// Site Settings.
import type { SanitySEO, SanitySiteSettings } from '../sanity/types';
import { urlForImage } from '../sanity/lib/image';
import { stegaClean } from '@sanity/client/stega';

const MAX_DESCRIPTION = 160;

export function getSiteName(settings: SanitySiteSettings): string {
  return settings.openGraphSiteName || settings.title;
}

/** Eén regel platte tekst van maximaal 160 tekens, afgebroken op een woord. */
export function toDescription(text?: unknown): string {
  if (typeof text !== 'string') return '';
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= MAX_DESCRIPTION) return clean;
  const cut = clean.slice(0, MAX_DESCRIPTION - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s.,;:]+$/, '')}…`;
}

/** Tekst uit de eerste introkolom van een pagina (Portable Text). */
function introText(node: any): string {
  const blocks = node?.introCols?.[0]?.content;
  if (!Array.isArray(blocks)) return '';
  return blocks
    .flatMap((block: any) => block?.children ?? [])
    .map((child: any) => child?.text ?? '')
    .join(' ');
}

function withSiteName(title: string, siteName: string): string {
  // Redacteuren zetten de naam soms zelf al in de SEO-titel
  return title.includes(siteName) ? title : `${title} | ${siteName}`;
}

/** Deelafbeelding als JPG van 1200×630, het formaat dat we ook in de meta-tags opgeven. */
function shareImageUrl(image: any): string {
  // coverMedia kan ook een videobestand zijn; alleen image-assets meenemen
  const id = image?.asset?._id ?? image?.asset?._ref;
  if (typeof id !== 'string' || !id.startsWith('image-')) return '';
  return (
    urlForImage(image)
      ?.width(1200)
      .height(630)
      .fit('crop')
      .format('jpg')
      .url() ?? ''
  );
}

export function getSeoData(
  rawNode: any,
  rawSettings: SanitySiteSettings,
  fallbackTitle: string,
) {
  // stegaClean: geen Visual Editing-tekens in <head> (title, meta, JSON-LD)
  const node = stegaClean(rawNode);
  const settings = stegaClean(rawSettings);
  const seo: SanitySEO = node?.seo ?? {};
  const defaults: SanitySEO = settings.defaultSeo ?? {};
  const siteName = getSiteName(settings);
  const isHome = node?._type === 'page' && node.pageType === 'homepage';

  const title = isHome
    ? seo.title || siteName
    : withSiteName(seo.title || node?.title || fallbackTitle, siteName);
  const description =
    toDescription(seo.description) ||
    toDescription(node?.hero?.intro) ||
    toDescription(introText(node)) ||
    toDescription(settings.description);

  // Een losse URL (imageUrl) of upload van het document wint van de inhoud,
  // en die wint van de standaardafbeelding.
  const image =
    seo.openGraph?.imageUrl ||
    [
      seo.openGraph?.image,
      seo.metaImage,
      node?.hero?.coverMedia,
      node?.thumbnail?.image,
      defaults.openGraph?.image,
      defaults.metaImage,
    ]
      .map(shareImageUrl)
      .find(Boolean) ||
    '/social-preview-image.png';

  return {
    siteName,
    title,
    description,
    keywords: seo.keywords?.length ? seo.keywords : (defaults.keywords ?? []),
    canonicalUrl: seo.canonicalUrl,
    image,
    openGraph: {
      title: seo.openGraph?.title || title,
      description: seo.openGraph?.description || description,
      type: seo.openGraph?.type || 'website',
    },
    twitter: {
      card: seo.twitter?.card || 'summary_large_image',
      site: seo.twitter?.site || settings.twitterSite,
      title: seo.twitter?.title || seo.openGraph?.title || title,
      description:
        seo.twitter?.description || seo.openGraph?.description || description,
      image:
        seo.twitter?.imageUrl || shareImageUrl(seo.twitter?.image) || image,
    },
    noIndex: seo.robots?.noIndex === true,
    noFollow: seo.robots?.noFollow === true,
  };
}

// Voorbeeldwaarden die nog in Site Settings → Footer staan. Die horen niet als
// feit in JSON-LD of llms.txt. Mag weg zodra de echte gegevens zijn ingevuld.
const PLACEHOLDERS = ['Address', 'City', 'info@mail.com', '+31612345678'];

function real(value?: string): string | undefined {
  const clean = value?.trim();
  return clean && !PLACEHOLDERS.includes(clean) ? clean : undefined;
}

/** Contactgegevens uit de footer, zonder voorbeeldwaarden. */
export function getContact(rawSettings: SanitySiteSettings) {
  const { footer } = stegaClean(rawSettings);
  const { street, city, country } = footer?.address ?? {};
  return {
    email: real(footer?.contact?.email),
    phone: real(footer?.contact?.phone),
    address: real(city)
      ? { street: real(street), city: real(city), country }
      : undefined,
    // https://instagram.com/ zonder profielnaam zegt niets over de organisatie
    sameAs: Object.values(footer?.social ?? {}).filter(
      (url): url is string =>
        typeof url === 'string' &&
        URL.canParse(url) &&
        new URL(url).pathname !== '/',
    ),
  };
}

const entityId = (site: URL) => new URL('/#entity', site).href;

/** Wie staat er achter de site. */
export function entityJsonLd(rawSettings: SanitySiteSettings, site: URL) {
  const settings = stegaClean(rawSettings);
  const { email, phone, address, sameAs } = getContact(settings);
  const logo = (settings.logo?.asset as any)?.url;

  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': entityId(site),
    name: getSiteName(settings),
    url: site.href,
    ...(settings.description && { description: settings.description }),
    ...(logo && { logo }),
    ...(email && { email }),
    ...(phone && { telephone: phone }),
    ...(address && {
      address: {
        '@type': 'PostalAddress',
        ...(address.street && { streetAddress: address.street }),
        addressLocality: address.city,
        ...(address.country && { addressCountry: address.country }),
      },
    }),
    ...(sameAs.length > 0 && { sameAs }),
  };
}

export function websiteJsonLd(rawSettings: SanitySiteSettings, site: URL) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': new URL('/#website', site).href,
    url: site.href,
    name: getSiteName(stegaClean(rawSettings)),
    inLanguage: 'en',
    publisher: { '@id': entityId(site) },
  };
}

/** Een case (documenttype `work`). */
export function projectJsonLd(
  rawNode: any,
  project: { description: string; image: string },
  url: string,
  site: URL,
) {
  const node = stegaClean(rawNode);
  return {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: node.title,
    url,
    ...(project.description && { description: project.description }),
    image: project.image,
    inLanguage: 'en',
    creator: { '@id': entityId(site) },
  };
}

/** JSON voor in een <script>: `<` escapen, zodat tekst de tag niet kan sluiten. */
export function serializeJsonLd(data: object): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
