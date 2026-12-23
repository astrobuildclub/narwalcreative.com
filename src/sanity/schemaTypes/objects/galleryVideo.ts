import { defineField, defineType } from 'sanity';
import { PlayIcon } from '@sanity/icons/Play';

// Video in een Gallery Block: speelt als stille loop, in het formaat van de galerij.
export default defineType({
  name: 'galleryVideo',
  title: 'Video',
  type: 'object',
  icon: PlayIcon,
  fields: [
    defineField({
      name: 'video',
      type: 'bunnyVideo',
      title: 'Video',
      description: 'Plays silently in a loop. Use this instead of a GIF.',
      validation: (Rule) =>
        Rule.custom((value) => {
          const video = value as
            { videoId?: string; status?: string } | undefined;
          if (!video?.videoId) return 'Upload a video';
          return video.status === 'ready' || 'The video is not ready yet';
        }),
    }),
    defineField({
      name: 'alt',
      type: 'string',
      title: 'Alt Text',
      description: 'What does the video show?',
      validation: (Rule) => Rule.required(),
    }),
    defineField({ name: 'caption', type: 'string', title: 'Caption' }),
  ],
  preview: {
    select: { title: 'alt', file: 'video.title' },
    prepare: ({ title, file }) => ({
      title: title || file || 'Video',
      subtitle: 'Video',
      media: PlayIcon,
    }),
  },
});
