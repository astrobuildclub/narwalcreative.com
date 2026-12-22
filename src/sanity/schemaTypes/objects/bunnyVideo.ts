import { defineField, defineType } from 'sanity';
import { BunnyVideoInput } from '../../components/BunnyVideoInput';

// Alleen het ID en wat kenmerken; het bestand staat bij Bunny Stream.
// De URL's maakt de server (src/lib/bunny.ts).
export default defineType({
  name: 'bunnyVideo',
  title: 'Video',
  type: 'object',
  components: { input: BunnyVideoInput },
  fields: [
    defineField({ name: 'videoId', type: 'string', title: 'Video ID' }),
    defineField({ name: 'title', type: 'string', title: 'File name' }),
    defineField({
      name: 'status',
      type: 'string',
      title: 'Status',
      options: { list: ['processing', 'ready', 'error'] },
    }),
    defineField({ name: 'width', type: 'number', title: 'Width' }),
    defineField({ name: 'height', type: 'number', title: 'Height' }),
    defineField({ name: 'duration', type: 'number', title: 'Seconds' }),
    defineField({ name: 'mp4Height', type: 'number', title: 'MP4 height' }),
  ],
});
