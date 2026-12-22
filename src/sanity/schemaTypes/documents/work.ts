import { defineType, defineField } from 'sanity';
import { FolderIcon } from '@sanity/icons/Folder';
import { orderRankField, orderRankOrdering } from '@sanity/orderable-document-list';
import { EXPERTISES, getExpertises } from '../../../lib/expertise';

export default defineType({
  name: 'work',
  title: 'Projects',
  type: 'document',
  icon: FolderIcon,
  orderings: [orderRankOrdering],
  groups: [
    {
      name: 'all',
      title: 'All Fields',
      default: true,
    },
    {
      name: 'general',
      title: 'General',
    },
    {
      name: 'content',
      title: 'Content',
    },
    {
      name: 'footer',
      title: 'Footer',
    },
    {
      name: 'meta',
      title: 'Meta',
    },
    {
      name: 'seo',
      title: 'SEO',
    },
  ],
  fields: [
    // Order rank field for manual sorting
    orderRankField({ type: 'work' }),
    
    // General group
    defineField({
      name: 'title',
      type: 'string',
      title: 'Project Title',
      validation: (Rule) => Rule.required().min(3).max(100),
      group: 'general',
    }),
    defineField({
      name: 'slug',
      type: 'slug',
      title: 'Slug',
      options: { source: 'title' },
      validation: (Rule) =>
        Rule.required().custom((slug) => {
          if (!slug?.current) return 'Slug is required';
          if (!/^[a-z0-9-]+$/.test(slug.current)) {
            return 'Slug can only contain lowercase letters, numbers, and hyphens';
          }
          return true;
        }),
      group: 'general',
    }),
    defineField({
      name: 'hero',
      type: 'object',
      title: 'Hero',
      fields: [
        defineField({
          name: 'title',
          type: 'string',
          title: 'Title',
        }),
        defineField({
          name: 'subtitle',
          type: 'string',
          title: 'Subtitle',
        }),
        defineField({
          name: 'intro',
          type: 'text',
          title: 'Intro',
        }),
        defineField({
          name: 'coverMedia',
          type: 'image',
          title: 'Cover Media',
          description:
            'Upload bij voorkeur in hoge resolutie (bijv. 1920px breed of groter). De site optimaliseert afbeeldingen automatisch.',
          options: { hotspot: true },
          fields: [
            defineField({
              name: 'alt',
              type: 'string',
              title: 'Alt Text',
            }),
          ],
        }),
      ],
      group: 'general',
    }),
    defineField({
      name: 'client',
      type: 'reference',
      title: 'Client',
      to: [{ type: 'client' }],
      group: 'general',
    }),
    defineField({
      name: 'expertise',
      type: 'array',
      title: 'Expertise',
      description:
        'Choose one or more. Shown as tags under the project on Home and Work, and used for the filter on Work.',
      of: [{ type: 'string' }],
      options: { list: [...EXPERTISES], layout: 'grid' },
      validation: (Rule) => [
        Rule.unique(),
        Rule.required()
          .min(1)
          .warning('Without expertise this project has no tags and is not in the filter.'),
      ],
      group: 'general',
    }),
    defineField({
      name: 'content',
      type: 'array',
      title: 'Project Content',
      of: [
        { type: 'textBlock' },
        { type: 'imageBlock' },
        { type: 'videoBlock' },
        { type: 'embedBlock' },
        { type: 'testimonialBlock' },
        { type: 'columnsBlock' },
        { type: 'colorBlock' },
        { type: 'galleryBlock' },
        { type: 'carouselBlock' },
        { type: 'textGridBlock' },
      ],
      group: 'content',
    }),
    // Footer group
    defineField({
      name: 'info',
      type: 'array',
      title: 'Info',
      of: [
        {
          type: 'block',
          styles: [
            { title: 'Normal', value: 'normal' },
            { title: 'Title', value: 'h3' },
            { title: 'Subtitle', value: 'h4' },
          ],
          lists: [
            { title: 'Bullet', value: 'bullet' },
            { title: 'Numbered', value: 'number' },
          ],
          marks: {
            decorators: [
              { title: 'Strong', value: 'strong' },
              { title: 'Emphasis', value: 'em' },
            ],
          },
        },
      ],
      group: 'footer',
    }),
    defineField({
      name: 'credits',
      type: 'array',
      title: 'Credits',
      of: [
        {
          type: 'block',
          styles: [
            { title: 'Normal', value: 'normal' },
            { title: 'Title', value: 'h3' },
            { title: 'Subtitle', value: 'h4' },
          ],
          lists: [
            { title: 'Bullet', value: 'bullet' },
            { title: 'Numbered', value: 'number' },
          ],
          marks: {
            decorators: [
              { title: 'Strong', value: 'strong' },
              { title: 'Emphasis', value: 'em' },
            ],
          },
        },
      ],
      group: 'footer',
    }),
    defineField({
      name: 'industry',
      type: 'reference',
      title: 'Industry',
      to: [{ type: 'industry' }],
      group: 'footer',
    }),
    defineField({
      name: 'services',
      type: 'array',
      title: 'Services',
      description: 'Shown as tags at the bottom of the project page.',
      of: [{ type: 'reference', to: [{ type: 'service' }] }],
      group: 'footer',
    }),
    defineField({
      name: 'tags',
      type: 'array',
      title: 'Tags',
      of: [{ type: 'string' }],
      options: {
        layout: 'tags',
      },
      group: 'footer',
    }),
    defineField({
      name: 'thumbnail',
      type: 'object',
      title: 'Thumbnail',
      fields: [
        defineField({
          name: 'image',
          type: 'image',
          title: 'Thumbnail Image',
          description:
            'Upload bij voorkeur in hoge resolutie. De site optimaliseert afbeeldingen automatisch (responsive, AVIF).',
          options: { hotspot: true },
          fields: [
            defineField({
              name: 'alt',
              type: 'string',
              title: 'Alt Text',
            }),
          ],
        }),
        defineField({
          name: 'size',
          type: 'string',
          title: 'Size',
          options: {
            list: [
              { title: 'Small', value: 'small' },
              { title: 'Default', value: 'default' },
              { title: 'Large', value: 'large' },
              { title: 'Full', value: 'full' },
            ],
          },
          initialValue: 'default',
        }),
        defineField({
          name: 'useVideo',
          type: 'boolean',
          title: 'Use Video',
          description: 'Enable to use video URL instead of image',
          initialValue: false,
        }),
        defineField({
          name: 'video',
          type: 'url',
          title: 'Video URL',
          description: 'Video URL for thumbnail',
          hidden: ({ parent }) => !parent?.useVideo,
          validation: (Rule) =>
            Rule.custom((value, context) => {
              const parent = context.parent as { useVideo?: boolean };
              if (parent?.useVideo && !value) {
                return 'Video URL is required when Use Video is enabled';
              }
              return true;
            }),
        }),
        defineField({
          name: 'aspectRatio',
          type: 'string',
          title: 'Aspect Ratio',
          description: 'Choose the aspect ratio for the thumbnail',
          options: {
            list: [
              { title: '16:9 (Widescreen)', value: '16:9' },
              { title: '5:4 (Portrait)', value: '5:4' },
              { title: '4:3 (Standard)', value: '4:3' },
              { title: '3:2 (Photo)', value: '3:2' },
              { title: '1:1 (Square)', value: '1:1' },
              { title: '2:3 (Portrait Photo)', value: '2:3' },
              { title: '3:4 (Portrait)', value: '3:4' },
              { title: '4:5 (Portrait)', value: '4:5' },
              { title: '9:16 (Vertical)', value: '9:16' },
            ],
          },
          initialValue: '16:9',
        }),
      ],
      group: 'meta',
    }),
    defineField({
      name: 'relatedProjects',
      type: 'array',
      title: 'Related Projects',
      of: [{ type: 'reference', to: [{ type: 'work' }] }],
      validation: (Rule) => Rule.max(3),
      group: 'meta',
    }),
    defineField({
      name: 'seo',
      title: 'SEO & Social Media',
      type: 'seoFields',
      group: 'seo',
    }),
  ],
  preview: {
    select: {
      title: 'title',
      expertise: 'expertise',
      media: 'thumbnail.image',
    },
    prepare({ title, expertise, media }) {
      return {
        title: title || 'Untitled Project',
        subtitle:
          getExpertises(expertise)
            .map((item) => item.title)
            .join(', ') || 'No expertise yet',
        media: media,
      };
    },
  },
});
