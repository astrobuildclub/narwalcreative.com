// SEO-velden zonder plugin, volgens _standards/SANITY.md §2.
// De typenamen (seoFields, robots, openGraph, twitter) en veldnamen komen van
// sanity-plugin-seofields, zodat bestaande data zonder migratie blijft werken.
// De redactie vult vier velden in. De rest is verouderd en alleen zichtbaar als er
// iets in staat. De site gebruikt die waarden nog en ze winnen van de gewone velden
// (src/lib/seo-helpers.ts): daarom niet alleen-lezen, anders kan niemand ze leegmaken.
import {
  defineField,
  defineType,
  type ConditionalPropertyCallback,
} from 'sanity';

const isEmpty = (value: unknown) =>
  value === undefined ||
  value === null ||
  value === '' ||
  (Array.isArray(value) && value.length === 0);

const whenEmpty: ConditionalPropertyCallback = ({ value }) => isEmpty(value);

// De plugin vulde deze waarden vanzelf in; daarvoor hoeft de groep niet te verschijnen.
const PLUGIN_DEFAULTS: Record<string, unknown> = {
  type: 'website',
  card: 'summary_large_image',
  imageType: 'upload',
};

const onlyDefaults: ConditionalPropertyCallback = ({ value }) =>
  Object.entries((value ?? {}) as Record<string, unknown>).every(
    ([key, item]) =>
      key.startsWith('_') || isEmpty(item) || PLUGIN_DEFAULTS[key] === item,
  );

// Site Settings gebruikt dit type voor de standaardwaarden: daar telt alleen het beeld.
const onSiteSettings: ConditionalPropertyCallback = ({ document }) =>
  document?._type === 'siteSettings';

const legacy = {
  deprecated: {
    reason: 'Overrides the fields above. Clear it to use those instead.',
  },
} as const;

const legacyField = (name: string, title: string, type = 'string') =>
  defineField({ name, title, type, hidden: whenEmpty });

const legacyImage = defineField({
  name: 'image',
  title: 'Image',
  type: 'image',
  options: { hotspot: true },
  fields: [defineField({ name: 'alt', title: 'Alt text', type: 'string' })],
  hidden: ({ value }) => !(value as { asset?: unknown } | undefined)?.asset,
});

const robots = defineType({
  name: 'robots',
  title: 'Search engines',
  type: 'object',
  fields: [
    defineField({
      name: 'noIndex',
      title: 'Hide from search engines',
      description: 'Also leaves the page out of the sitemap and /llms.txt.',
      type: 'boolean',
      initialValue: false,
    }),
    defineField({
      name: 'noFollow',
      title: 'Do not follow links',
      type: 'boolean',
      ...legacy,
      hidden: ({ value }) => value !== true,
    }),
  ],
});

const openGraph = defineType({
  name: 'openGraph',
  title: 'Open Graph',
  type: 'object',
  fields: [
    legacyField('url', 'URL', 'url'),
    legacyField('title', 'Title'),
    legacyField('description', 'Description', 'text'),
    legacyField('siteName', 'Site name'),
    legacyField('type', 'Type'),
    legacyField('imageType', 'Image type'),
    legacyImage,
    legacyField('imageUrl', 'Image URL', 'url'),
  ],
});

const twitter = defineType({
  name: 'twitter',
  title: 'X (Twitter)',
  type: 'object',
  fields: [
    legacyField('card', 'Card'),
    legacyField('site', 'Site handle'),
    legacyField('creator', 'Creator handle'),
    legacyField('title', 'Title'),
    legacyField('description', 'Description', 'text'),
    legacyField('imageType', 'Image type'),
    legacyImage,
    legacyField('imageUrl', 'Image URL', 'url'),
  ],
});

const seoFields = defineType({
  name: 'seoFields',
  title: 'SEO',
  type: 'object',
  fields: [
    defineField({
      name: 'title',
      title: 'Title',
      description: 'Empty = the page title.',
      type: 'string',
      validation: (Rule) =>
        Rule.max(60).warning('Search engines show about 60 characters'),
      hidden: onSiteSettings,
    }),
    defineField({
      name: 'description',
      title: 'Description',
      description: 'Empty = the intro of the page or the site description.',
      type: 'text',
      rows: 3,
      validation: (Rule) =>
        Rule.max(160).warning('Search engines show about 155 characters'),
      hidden: onSiteSettings,
    }),
    defineField({
      name: 'metaImage',
      title: 'Share image',
      description:
        'Shown when someone shares a link. Empty = the main image of the page, then the default from Site Settings.',
      type: 'image',
      options: { hotspot: true },
    }),
    defineField({
      name: 'robots',
      title: 'Search engines',
      type: 'robots',
      hidden: onSiteSettings,
    }),
    defineField({
      name: 'keywords',
      title: 'Keywords',
      type: 'array',
      of: [{ type: 'string' }],
      ...legacy,
      hidden: whenEmpty,
    }),
    defineField({
      name: 'canonicalUrl',
      title: 'Canonical URL',
      type: 'url',
      ...legacy,
      hidden: whenEmpty,
    }),
    defineField({
      name: 'openGraph',
      title: 'Open Graph',
      type: 'openGraph',
      ...legacy,
      hidden: onlyDefaults,
    }),
    defineField({
      name: 'twitter',
      title: 'X (Twitter)',
      type: 'twitter',
      ...legacy,
      hidden: onlyDefaults,
    }),
  ],
});

export const seoTypes = [robots, openGraph, twitter, seoFields];
