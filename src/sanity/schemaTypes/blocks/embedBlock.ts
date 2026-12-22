import { defineType, defineField } from 'sanity';
import { CodeIcon } from '@sanity/icons/Code';
import { parseEmbed } from '../../../lib/embed';

export default defineType({
  name: 'embedBlock',
  title: 'Embed Block',
  type: 'object',
  icon: CodeIcon,
  fields: [
    defineField({
      name: 'title',
      type: 'string',
      title: 'Embed Title',
    }),
    defineField({
      name: 'code',
      type: 'text',
      title: 'Embed Code',
      description:
        'YouTube or Vimeo only: paste the embed code or the video URL. The video loads after the visitor allows it.',
      validation: (Rule) =>
        Rule.required().custom((code?: string) =>
          !code || parseEmbed(code)
            ? true
            : 'Only YouTube and Vimeo videos are supported.',
        ),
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
          { title: 'Full Width', value: 'full' },
        ],
      },
      initialValue: 'content',
    }),
    defineField({
      name: 'aspectRatio',
      type: 'string',
      title: 'Aspect Ratio',
      description: 'e.g., 16/9, 4/3, 1/1',
      initialValue: '16/9',
    }),
  ],
  preview: {
    select: {
      title: 'title',
      code: 'code',
      size: 'size',
      aspectRatio: 'aspectRatio',
    },
    prepare({ title, size, aspectRatio }) {
      return {
        title: title || 'Embed Block',
        subtitle: `Embed Block • ${aspectRatio || '16/9'} • ${size || 'content'}`,
      };
    },
  },
});
