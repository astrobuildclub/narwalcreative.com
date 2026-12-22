// Objects
import slide from './objects/slide';
import bunnyVideo from './objects/bunnyVideo';
import galleryVideo from './objects/galleryVideo';
import { seoTypes } from './objects/seoFields';

// Blocks
import textBlock from './blocks/textBlock';
import imageBlock from './blocks/imageBlock';
import videoBlock from './blocks/videoBlock';
import embedBlock from './blocks/embedBlock';
import testimonialBlock from './blocks/testimonialBlock';
import columnsBlock from './blocks/columnsBlock';
import colorBlock from './blocks/colorBlock';
import galleryBlock from './blocks/galleryBlock';
import carouselBlock from './blocks/carouselBlock';
import textGridBlock from './blocks/textGridBlock';
import teamBlock from './blocks/teamBlock';
import servicesBlock from './blocks/servicesBlock';
import clientsBlock from './blocks/clientsBlock';
import addressBlock from './blocks/addressBlock';

// Documents
import page from './documents/page';
import work from './documents/work';
import client from './documents/client';
import service from './documents/service';
import industry from './documents/industry';
import teamMember from './documents/teamMember';
import career from './documents/career';
import siteSettings from './documents/siteSettings';

export const schemaTypes = [
  // Objects
  slide,
  bunnyVideo,
  galleryVideo,
  ...seoTypes,

  // Blocks
  textBlock,
  imageBlock,
  videoBlock,
  embedBlock,
  testimonialBlock,
  columnsBlock,
  colorBlock,
  galleryBlock,
  carouselBlock,
  textGridBlock,
  teamBlock,
  servicesBlock,
  clientsBlock,
  addressBlock,

  // Documents
  page,
  work,
  client,
  service,
  industry,
  teamMember,
  career,
  siteSettings,
];
