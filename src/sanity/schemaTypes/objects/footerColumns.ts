import { defineArrayMember, defineField } from 'sanity';
import { EnvelopeIcon } from '@sanity/icons/Envelope';
import { PinIcon } from '@sanity/icons/Pin';
import { TextIcon } from '@sanity/icons/Text';
import { UsersIcon } from '@sanity/icons/Users';
import { MobileDeviceIcon } from '@sanity/icons/MobileDevice';
import type { ComponentType } from 'react';

/**
 * Kolommen van de footer (Site Settings → Footer → Columns).
 * Hier staan alleen titel en volgorde; adres, contact en socials komen uit
 * *Organisation*, zodat ze op één plek staan. Weergave: SiteFooter.astro.
 */
const column = (
  name: string,
  title: string,
  subtitle: string,
  icon: ComponentType,
  heading: string,
) =>
  defineArrayMember({
    type: 'object',
    name,
    title,
    icon,
    fields: [
      defineField({
        name: 'title',
        type: 'string',
        title: 'Title',
        description: subtitle,
        initialValue: heading,
      }),
    ],
    preview: {
      select: { title: 'title' },
      prepare: ({ title: value }) => ({ title: value || title, subtitle }),
    },
  });

export const footerColumns = defineField({
  name: 'columns',
  type: 'array',
  title: 'Columns',
  description:
    'Drag to change the order. The newsletter always gets its own row below the columns. A column without details is left out. Empty list = newsletter, address, social media and contact.',
  of: [
    column('footerNewsletter', 'Newsletter', 'Sign-up form, on its own row below the columns', EnvelopeIcon, 'Join our Newsletter'),
    column('footerAddress', 'Address', 'Address from Organisation', PinIcon, 'Address'),
    column('footerSocials', 'Social media', 'Social media from Organisation', UsersIcon, 'Socialize'),
    column('footerContact', 'Contact', 'Phone and email from Organisation', MobileDeviceIcon, 'Get in touch'),
    defineArrayMember({
      type: 'object',
      name: 'footerText',
      title: 'Text and links',
      icon: TextIcon,
      fields: [
        defineField({ name: 'title', type: 'string', title: 'Title' }),
        defineField({
          name: 'text',
          type: 'array',
          title: 'Text',
          description: 'Press Shift+Enter for a new line.',
          validation: (Rule) => Rule.required(),
          of: [
            defineArrayMember({
              type: 'block',
              styles: [{ title: 'Normal', value: 'normal' }],
              lists: [],
              marks: {
                decorators: [
                  { title: 'Strong', value: 'strong' },
                  { title: 'Emphasis', value: 'em' },
                ],
                annotations: [
                  {
                    name: 'link',
                    type: 'object',
                    title: 'Link',
                    fields: [{ name: 'link', type: 'link', title: 'Link' }],
                  },
                ],
              },
            }),
          ],
        }),
      ],
      preview: {
        select: { title: 'title' },
        prepare: ({ title }) => ({
          title: title || 'Text and links',
          subtitle: 'Text and links',
        }),
      },
    }),
  ],
  validation: (Rule) => [
    // Elke vaste kolom hooguit één keer: het formulier heeft vaste id's.
    Rule.custom((columns) => {
      const fixed = ((columns ?? []) as Array<{ _type: string }>)
        .map(({ _type }) => _type)
        .filter((type) => type !== 'footerText');
      return (
        new Set(fixed).size === fixed.length ||
        'Newsletter, address, social media and contact can each be used once.'
      );
    }),
    Rule.max(5).warning('More than 4 columns next to the newsletter get narrow or continue on a second row.'),
  ],
});
