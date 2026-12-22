import type { DocumentActionComponent, Template } from 'sanity';

/**
 * ID van het bestaande Site Settings-document. De standaard gebruikt `siteSettings`; hier
 * houden we het oorspronkelijke ID aan, zodat het document niet verhuisd hoeft te worden.
 */
export const SITE_SETTINGS_ID = 'e3989111-7f84-40b3-aa45-c9ce1b617cff';

const SINGLETON_TYPES = new Set(['siteSettings']);
const SINGLETON_ACTIONS = new Set(['publish', 'discardChanges', 'restore']);

/** Singletons: wel bewerken, niet verwijderen, dupliceren of depubliceren. */
export const singletonActions = (
  actions: DocumentActionComponent[],
  { schemaType }: { schemaType: string },
) =>
  SINGLETON_TYPES.has(schemaType)
    ? actions.filter(({ action }) => action && SINGLETON_ACTIONS.has(action))
    : actions;

/** Tags en mappen van sanity-plugin-media: die maak je in het tabblad Media. */
const MEDIA_TYPES = new Set(['media.tag', 'media.folder']);

/** Singletons en mediatypes niet aanbieden bij "Create new document". */
export const creatableTemplates = (templates: Template[]) =>
  templates.filter(
    ({ schemaType }) =>
      !SINGLETON_TYPES.has(schemaType) && !MEDIA_TYPES.has(schemaType),
  );
