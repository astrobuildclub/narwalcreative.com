import { defineArrayMember, defineField } from 'sanity';

/** Logorij boven de onderste regel van de footer. Weergave: SiteFooter.astro. */
export const footerLogos = defineField({
  name: 'logos',
  type: 'array',
  title: 'Logos',
  description:
    'Memberships, certificates or partners. Shown in a row above the bottom line. Drag to change the order.',
  of: [
    defineArrayMember({
      type: 'object',
      name: 'footerLogo',
      title: 'Logo',
      fields: [
        defineField({
          name: 'image',
          type: 'image',
          title: 'Logo',
          description:
            'SVG with a transparent background. Shown in one colour: the text colour of the footer.',
          options: { accept: 'image/svg+xml' },
          validation: (Rule) => Rule.required().assetRequired(),
        }),
        defineField({
          name: 'name',
          type: 'string',
          title: 'Name',
          description: 'Read aloud by screen readers, for example "BNO Member".',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'url',
          type: 'url',
          title: 'Link',
          description: 'Optional.',
          validation: (Rule) => Rule.uri({ scheme: ['https'] }),
        }),
      ],
      preview: { select: { title: 'name', subtitle: 'url', media: 'image' } },
    }),
  ],
});
