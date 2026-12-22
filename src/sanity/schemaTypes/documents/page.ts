import { defineType, defineField } from 'sanity';
import { DocumentIcon } from '@sanity/icons/Document';

export default defineType({
  name: 'page',
  title: 'Pages',
  type: 'document',
  icon: DocumentIcon,
  groups: [
    {
      name: 'content',
      title: 'Content',
      default: true,
    },
    {
      name: 'homepage',
      title: 'Homepage Settings',
    },
    {
      name: 'seo',
      title: 'SEO',
    },
  ],
  fields: [
    defineField({
      name: 'title',
      type: 'string',
      title: 'Page Title',
      validation: (Rule) => Rule.required().min(3).max(100),
      group: 'content',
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
      group: 'content',
    }),
    defineField({
      name: 'pageType',
      type: 'string',
      title: 'Page Type',
      options: {
        list: [
          { title: 'Homepage', value: 'homepage' },
          { title: 'Default', value: 'default' },
          { title: 'About', value: 'about' },
          { title: 'Services', value: 'services' },
          { title: 'Contact', value: 'contact' },
          { title: 'Work Overview', value: 'work' },
          { title: 'Terms & Conditions', value: 'terms' },
        ],
      },
      initialValue: 'default',
      validation: (Rule) => Rule.required(),
      group: 'content',
    }),
    defineField({
      name: 'expertiseHeading',
      type: 'string',
      title: 'Filter heading',
      description: 'Heading above the expertise filter. Empty = "Expertise".',
      placeholder: 'Expertise',
      hidden: ({ document }) => document?.pageType !== 'work',
      group: 'content',
    }),
    defineField({
      name: 'introCols',
      type: 'array',
      title: 'Intro Columns',
      description: (({
        document,
      }: {
        document?: { pageType?: string };
      }): string => {
        const isWorkPage = document?.pageType === 'work';
        return isWorkPage
          ? 'Maximum 1 column for Work Overview pages (Project Filter will be in column 2)'
          : 'Maximum 2 columns for intro text';
      }) as any,
      of: [
        {
          type: 'object',
          name: 'introColumn',
          title: 'Intro Column',
          fields: [
            defineField({
              name: 'content',
              type: 'array',
              title: 'Column Content',
              of: [
                {
                  type: 'block',
                  styles: [
                    { title: 'Normal', value: 'normal' },
                    { title: 'H3', value: 'h3' },
                    { title: 'H4', value: 'h4' },
                  ],
                  marks: {
                    decorators: [
                      { title: 'Strong', value: 'strong' },
                      { title: 'Emphasis', value: 'em' },
                      { title: 'Underline', value: 'underline' },
                    ],
                    annotations: [
                      {
                        name: 'link',
                        type: 'object',
                        title: 'Link',
                        fields: [
                          {
                            name: 'link',
                            type: 'link',
                            title: 'Link',
                          },
                          {
                            name: 'videoUrl',
                            type: 'url',
                            title: 'Video URL',
                            description: 'Optional MP4 URL for hover preview.',
                          },
                        ],
                      },
                    ],
                  },
                },
              ],
              validation: (Rule) => Rule.required(),
            }),
          ],
          preview: {
            select: {
              content: 'content',
            },
            prepare({ content }) {
              const text = content?.[0]?.children?.[0]?.text || 'Empty column';
              return {
                title:
                  text?.substring(0, 50) + (text?.length > 50 ? '...' : ''),
                subtitle: 'Intro Column',
              };
            },
          },
        },
      ],
      validation: (Rule) =>
        Rule.custom((value, context) => {
          const isWorkPage = context.document?.pageType === 'work';
          if (isWorkPage && value && value.length > 1) {
            return 'Work Overview pages can only have 1 intro column';
          }
          if (!isWorkPage && value && value.length > 2) {
            return 'Maximum 2 columns allowed';
          }
          return true;
        }),
      group: 'content',
    }),
    defineField({
      name: 'slides',
      type: 'array',
      title: 'Homepage Carousel Slides',
      description: 'Only visible on homepage',
      hidden: ({ document }) => document?.pageType !== 'homepage',
      of: [{ type: 'slide' }],
      validation: (Rule) => Rule.max(10),
      group: 'homepage',
    }),
    defineField({
      name: 'featuredProjects',
      type: 'array',
      title: 'Featured Projects',
      description: 'Only visible on homepage',
      hidden: ({ document }) => document?.pageType !== 'homepage',
      of: [
        {
          type: 'reference',
          to: [{ type: 'work' }],
          options: {
            disableNew: true,
          },
        },
      ],
      group: 'homepage',
      options: {
        sortable: true,
      },
    }),
    defineField({
      name: 'content',
      type: 'array',
      title: 'Page Content',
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
        { type: 'teamBlock' },
        { type: 'servicesBlock' },
        { type: 'clientsBlock' },
        { type: 'addressBlock' },
      ],
      group: 'content',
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
      pageType: 'pageType',
    },
    prepare({ title, pageType }) {
      return {
        title: title || 'Untitled Page',
        subtitle: pageType,
      };
    },
  },
});
