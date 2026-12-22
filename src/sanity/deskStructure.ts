import type { StructureResolver } from 'sanity/structure';
import { orderableDocumentListDeskItem } from '@sanity/orderable-document-list';
import { CogIcon } from '@sanity/icons/Cog';
import { FolderIcon } from '@sanity/icons/Folder';
import { SITE_SETTINGS_ID } from './lib/singletons';

// Indeling volgens ~/Code/_standards/SANITY.md §0
export const structure: StructureResolver = (S, context) =>
  S.list()
    .title('Content')
    .items([
      orderableDocumentListDeskItem({
        type: 'work',
        title: 'Projects',
        id: 'orderable-projects',
        icon: FolderIcon,
        S,
        context,
      }),
      S.documentTypeListItem('page').title('Pages'),

      S.divider(),

      S.documentTypeListItem('client').title('Clients'),
      S.documentTypeListItem('service').title('Services'),
      S.documentTypeListItem('industry').title('Industries'),
      S.documentTypeListItem('teamMember').title('Team Members'),
      S.documentTypeListItem('career').title('Careers'),

      S.divider(),

      // Singleton: opent direct het document, zonder tussenlijst
      S.listItem()
        .title('Site Settings')
        .id('siteSettings')
        .icon(CogIcon)
        .child(
          S.document()
            .schemaType('siteSettings')
            .documentId(SITE_SETTINGS_ID)
            .title('Site Settings'),
        ),
    ]);
