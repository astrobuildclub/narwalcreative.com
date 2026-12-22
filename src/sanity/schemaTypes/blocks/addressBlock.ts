import { defineType, defineField } from 'sanity';
import { PinIcon } from '@sanity/icons/Pin';

// Adres, e-mail en telefoon komen uit Site Settings → Organisation: hier geen velden voor toevoegen.
export default defineType({
  name: 'addressBlock',
  title: 'Address Block',
  type: 'object',
  icon: PinIcon,
  fields: [
    defineField({
      name: 'title',
      type: 'string',
      title: 'Block Title',
      description:
        'The address, email and phone number come from Site Settings → Organisation.',
      initialValue: 'Visit us',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'image',
      type: 'image',
      title: 'Photo',
      description: 'Shown next to the address, cropped to 4:3.',
      options: { hotspot: true },
      fields: [
        defineField({
          name: 'alt',
          type: 'string',
          title: 'Alt Text',
          description: 'What is in the photo, for screen readers.',
          validation: (Rule) =>
            Rule.custom((alt, { parent }) =>
              (parent as { asset?: unknown })?.asset && !alt
                ? 'Describe the photo.'
                : true,
            ),
        }),
      ],
    }),
  ],
  preview: {
    select: { title: 'title', media: 'image' },
    prepare: ({ title, media }) => ({
      title: title || 'Address Block',
      subtitle: 'Address Block',
      media: media ?? PinIcon,
    }),
  },
});
