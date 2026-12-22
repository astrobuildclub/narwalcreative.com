import { defineType, defineField, type StringRule } from 'sanity';
import { CogIcon } from '@sanity/icons/Cog';
import { footerColumns } from '../objects/footerColumns';
import { footerLogos } from '../objects/footerLogos';
import { ADS_ID, GA_ID } from '../../../lib/analytics';

// Verplicht zodra de bijbehorende dienst is gekozen.
const requiredFor =
  (service: string, check?: (value: string) => true | string) =>
  (Rule: StringRule) =>
    Rule.custom((value, { parent }) => {
      if ((parent as { dienst?: string } | undefined)?.dienst !== service) {
        return true;
      }
      if (!value) return 'Required for this service.';
      return check?.(value) ?? true;
    });

export default defineType({
  name: 'siteSettings',
  title: 'Site Settings',
  type: 'document',
  icon: CogIcon,
  // Singleton: zie src/sanity/lib/singletons.ts
  groups: [
    {
      name: 'general',
      title: 'General',
      default: true,
    },
    {
      name: 'organisation',
      title: 'Organisation',
    },
    {
      name: 'navigation',
      title: 'Navigation',
    },
    {
      name: 'footer',
      title: 'Footer',
    },
    {
      name: 'seo',
      title: 'SEO',
    },
    {
      name: 'ai',
      title: 'AI',
    },
    {
      name: 'analytics',
      title: 'Analytics',
    },
  ],
  fields: [
    defineField({
      name: 'title',
      type: 'string',
      title: 'Name',
      description:
        'Used everywhere: page titles, footer, search engines and social media.',
      validation: (Rule) => Rule.required().min(3).max(60),
      group: 'general',
    }),
    defineField({
      name: 'description',
      type: 'text',
      title: 'Site Description',
      description:
        'Shown in search engines and on social media for pages without an SEO description or intro of their own.',
      validation: (Rule) => Rule.required().min(10).max(160),
      group: 'general',
    }),
    defineField({
      name: 'logo',
      type: 'image',
      title: 'Site Logo',
      options: { hotspot: true },
      group: 'general',
      fields: [
        defineField({
          name: 'alt',
          type: 'string',
          title: 'Alt Text',
        }),
      ],
    }),
    // Enige plek voor deze gegevens: voedt de footer, JSON-LD en /llms.txt
    defineField({
      name: 'organisation',
      type: 'object',
      title: 'Organisation',
      description:
        'The only place for these details. Shown in the footer and passed on to search engines. Empty fields are left out.',
      group: 'organisation',
      fields: [
        defineField({
          name: 'street',
          type: 'string',
          title: 'Street and number',
        }),
        defineField({
          name: 'postalCode',
          type: 'string',
          title: 'Postal code',
        }),
        defineField({ name: 'city', type: 'string', title: 'City' }),
        defineField({ name: 'country', type: 'string', title: 'Country' }),
        defineField({ name: 'phone', type: 'string', title: 'Phone number' }),
        defineField({
          name: 'email',
          type: 'string',
          title: 'Email address',
          validation: (Rule) => Rule.email(),
        }),
        defineField({
          name: 'kvk',
          type: 'string',
          title: 'Chamber of Commerce number (KvK)',
        }),
        defineField({ name: 'vat', type: 'string', title: 'VAT number' }),
        defineField({
          name: 'socials',
          type: 'array',
          title: 'Social media',
          description: 'Drag to change the order in the footer.',
          of: [
            {
              type: 'object',
              name: 'social',
              fields: [
                defineField({
                  name: 'label',
                  type: 'string',
                  title: 'Name',
                  validation: (Rule) => Rule.required(),
                }),
                defineField({
                  name: 'url',
                  type: 'url',
                  title: 'Link to the profile',
                  validation: (Rule) =>
                    Rule.required().uri({ scheme: ['https'] }),
                }),
              ],
              preview: { select: { title: 'label', subtitle: 'url' } },
            },
          ],
        }),
      ],
    }),
    defineField({
      name: 'navigation',
      type: 'object',
      title: 'Main Navigation',
      group: 'navigation',
      fields: [
        defineField({
          name: 'menuItems',
          type: 'array',
          title: 'Menu Items',
          of: [
            {
              type: 'object',
              name: 'menuItem',
              title: 'Menu Item',
              fields: [
                defineField({
                  name: 'label',
                  type: 'string',
                  title: 'Menu Label',
                  validation: (Rule) => Rule.required(),
                }),
                defineField({
                  name: 'link',
                  type: 'link',
                  title: 'Menu Link',
                  validation: (Rule) => Rule.required(),
                }),
                defineField({
                  name: 'order',
                  type: 'number',
                  title: 'Menu Order',
                  initialValue: 0,
                }),
              ],
              preview: {
                select: {
                  title: 'label',
                  subtitle: 'link.url',
                },
              },
            },
          ],
        }),
      ],
    }),
    defineField({
      name: 'footer',
      type: 'object',
      title: 'Footer Settings',
      group: 'footer',
      fields: [
        defineField({
          name: 'headline',
          type: 'text',
          title: 'Headline',
          description: 'Press Enter for a new line.',
          rows: 2,
        }),
        footerColumns,
        footerLogos,
        defineField({
          name: 'termsAndConditions',
          type: 'file',
          title: 'Terms & Conditions',
          description:
            'PDF. The footer links to the page with type Terms & Conditions, which offers this file as a download. Without such a page the footer links to the PDF.',
          options: {
            accept: '.pdf',
          },
        }),
      ],
    }),
    defineField({
      name: 'twitterSite',
      type: 'string',
      title: 'X (Twitter) Site Handle',
      description: 'Your X/Twitter handle (e.g., @yourhandle)',
      group: 'seo',
    }),
    defineField({
      name: 'defaultSeo',
      type: 'seoFields',
      title: 'Default SEO',
      description:
        'The share image for pages without an image of their own. The default title and description are under General: Name and Site Description.',
      group: 'seo',
    }),
    // AI: voedt /llms.txt en /robots.txt, zie _standards/SEO.md
    defineField({
      name: 'llmsIntro',
      type: 'text',
      title: 'Introduction for AI assistants',
      description:
        'Two or three sentences: who, what, for whom, where. Shown at the top of /llms.txt. Empty = the site description.',
      rows: 4,
      group: 'ai',
    }),
    defineField({
      name: 'allowAiTraining',
      type: 'boolean',
      title: 'AI models may use the content for training',
      description:
        'Off = training crawlers (GPTBot, ClaudeBot, Google-Extended, …) are blocked. AI search stays allowed. Not set counts as on.',
      initialValue: true,
      group: 'ai',
    }),
    // Statistiek: enige plek voor de dienst en het ID, zie _standards/CONSENT.md §2
    defineField({
      name: 'analytics',
      type: 'object',
      title: 'Analytics',
      description:
        'Changes apply without a deploy. Google Analytics turns on the cookie banner and only loads after consent.',
      group: 'analytics',
      fields: [
        defineField({
          name: 'dienst',
          type: 'string',
          title: 'Service',
          initialValue: 'geen',
          options: {
            layout: 'radio',
            list: [
              { title: 'None', value: 'geen' },
              { title: 'Umami (no cookies)', value: 'umami' },
              { title: 'Plausible (no cookies)', value: 'plausible' },
              { title: 'Google Analytics (with consent)', value: 'google' },
            ],
          },
        }),
        defineField({
          name: 'umamiId',
          type: 'string',
          title: 'Umami website ID',
          hidden: ({ parent }) => parent?.dienst !== 'umami',
          validation: requiredFor('umami'),
        }),
        defineField({
          name: 'umamiScript',
          type: 'url',
          title: 'Umami script (empty = Umami Cloud)',
          hidden: ({ parent }) => parent?.dienst !== 'umami',
        }),
        defineField({
          name: 'plausibleDomein',
          type: 'string',
          title: 'Plausible domain',
          hidden: ({ parent }) => parent?.dienst !== 'plausible',
          validation: requiredFor('plausible'),
        }),
        defineField({
          name: 'plausibleScript',
          type: 'url',
          title: 'Plausible script (empty = plausible.io)',
          hidden: ({ parent }) => parent?.dienst !== 'plausible',
        }),
        defineField({
          name: 'googleId',
          type: 'string',
          title: 'GA4 measurement ID (G-…)',
          description:
            'Google Analytics → Admin → Data streams. Keep "Page changes based on browser history events" on there: that is how page changes on this site are counted.',
          hidden: ({ parent }) => parent?.dienst !== 'google',
          validation: requiredFor('google', (id) =>
            GA_ID.test(id) ? true : 'Must look like G-XXXXXXXXXX.',
          ),
        }),
        defineField({
          name: 'googleAdsId',
          type: 'string',
          title: 'Google Ads ID (AW-…)',
          description:
            'Optional, for conversions and remarketing. Adds a separate choice for advertising to the cookie banner, and asks all visitors again.',
          hidden: ({ parent }) => parent?.dienst !== 'google',
          validation: (Rule) =>
            Rule.custom((id) =>
              !id || ADS_ID.test(id) ? true : 'Must look like AW-123456789.',
            ),
        }),
      ],
    }),
  ],
  preview: {
    select: {
      title: 'title',
      subtitle: 'description',
    },
    prepare({ title, subtitle }) {
      return {
        title: title || 'Site Settings',
        subtitle: subtitle || 'Configure your site settings',
        media: 'Settings',
      };
    },
  },
});
