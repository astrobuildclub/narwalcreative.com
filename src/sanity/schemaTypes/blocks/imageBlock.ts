import { defineType, defineField } from 'sanity';
import { ImageIcon } from '@sanity/icons/Image';

export default defineType({
  name: 'imageBlock',
  type: 'object',
  title: 'Image Block',
  icon: ImageIcon,
  fields: [
    defineField({
      name: 'image',
      type: 'image',
      title: 'Image',
      description:
        'Upload bij voorkeur in hoge resolutie. De site optimaliseert afbeeldingen automatisch (responsive, AVIF).',
      options: { hotspot: true },
      fields: [
        {
          name: 'alt',
          type: 'string',
          title: 'Alt Text',
          validation: (Rule) => Rule.required(),
        },
        { name: 'caption', type: 'string', title: 'Caption' },
      ],
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'showCaption',
      type: 'boolean',
      title: 'Show Caption',
      initialValue: false,
    }),
    defineField({
      name: 'size',
      type: 'string',
      title: 'Size',
      options: {
        list: [
          { title: 'Content (Default)', value: 'content' },
          { title: 'Popout', value: 'popout' },
          { title: 'Feature', value: 'feature' },
          { title: 'Page', value: 'page' },
          { title: 'Full Width', value: 'full' },
        ],
      },
      initialValue: 'content',
    }),
  ],
  preview: {
    select: { media: 'image', size: 'size' },
    prepare({ media, size }) {
      return {
        title: 'Image Block',
        subtitle: `Image Block • ${size || 'content'}`,
        media,
      };
    },
  },
});
