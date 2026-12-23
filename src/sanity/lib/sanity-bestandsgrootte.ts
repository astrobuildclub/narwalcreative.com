// Houdt te grote afbeeldingen en bestanden tegen in de Sanity Studio.
// Bron: ~/Code/_standards/snippets/sanity-bestandsgrootte.ts (IMAGES.md §4). Niet in het project aanpassen;
// andere grenzen of een Engelse Studio geef je mee als opties.
//
//   > 5 MB   waarschuwing, publiceren kan
//   > 20 MB  fout, publiceren kan niet. Behalve als het bestand al in gepubliceerde content staat:
//            dan een waarschuwing, zodat bestaande pagina's gewoon te bewerken blijven.
//
// De validatie loopt ná het uploaden: het bestand staat dan al in Sanity. Ze houdt het publiceren tegen.
//
// Alle velden in één keer, in sanity.config.ts:
//   schema: { types: metBestandsgrootte(schemaTypes) }
// Of per veld:
//   validation: (rule) => [rule.required(), ...bestandsgrootte(rule)]
import type { CustomValidatorResult, SchemaTypeDefinition, ValidationContext } from 'sanity';

export interface BestandsgrootteOpties {
  /** Waarschuwing boven dit aantal MB. Standaard 5. */
  waarschuwing?: number;
  /** Fout boven dit aantal MB. Standaard 20. */
  fout?: number;
  /** Taal van de Studio. Standaard 'nl'. */
  taal?: 'nl' | 'en';
}

interface Asset {
  size: number;
  mimeType?: string;
}

// 1 MB = 1.000.000 bytes, zoals Finder. De Studio zelf deelt door 1.048.576 en toont dus een iets lager getal.
const MB = 1_000_000;
const API_VERSION = '2025-02-19';

const TEKSTEN = {
  nl: {
    grootte: (mb: string, max: number) => `Dit bestand is ${mb} MB, het advies is maximaal ${max} MB.`,
    teGroot: (mb: string, max: number) => `Dit bestand is ${mb} MB. Boven ${max} MB kun je niet publiceren.`,
    inGebruik: 'Het staat al in gepubliceerde content, dus publiceren kan. Vervang het als het lukt.',
    gif: 'Gebruik in plaats van een gif een video: die is veel kleiner en scherper.',
    video: 'Zet de video op een videodienst en gebruik hier de link.',
    beeld: 'Verklein de afbeelding tot maximaal 3200 pixels breed en bewaar foto’s als jpg.',
    bestand: 'Maak het bestand kleiner, bijvoorbeeld door een pdf te comprimeren.',
  },
  en: {
    grootte: (mb: string, max: number) => `This file is ${mb} MB, we recommend ${max} MB at most.`,
    teGroot: (mb: string, max: number) => `This file is ${mb} MB. You can't publish files over ${max} MB.`,
    inGebruik: 'It is already used in published content, so you can still publish. Replace it if you can.',
    gif: 'Use a video instead of a gif: it is much smaller and sharper.',
    video: 'Put the video on a video service and use the link here.',
    beeld: 'Resize the image to 3200 pixels wide at most and save photos as jpg.',
    bestand: 'Make the file smaller, for example by compressing the PDF.',
  },
};

// Een asset verandert nooit na het uploaden, dus één keer opzoeken per sessie is genoeg.
const cache = new Map<string, Promise<Asset | null>>();

function zoekAsset(ref: string, context: ValidationContext): Promise<Asset | null> {
  const client = context.getClient({ apiVersion: API_VERSION });
  const { projectId, dataset } = client.config();
  const sleutel = `${projectId}/${dataset}/${ref}`;
  let asset = cache.get(sleutel);
  if (!asset) {
    asset = client.fetch<Asset | null>('*[_id == $ref][0]{size, mimeType}', { ref });
    cache.set(sleutel, asset);
    // Niets gevonden of geen verbinding: de volgende keer opnieuw proberen.
    asset.then(
      (gevonden) => gevonden ?? cache.delete(sleutel),
      () => cache.delete(sleutel),
    );
  }
  return asset;
}

/** Staat het bestand al in gepubliceerde content (dit document of een ander)? */
function alGepubliceerd(ref: string, context: ValidationContext): Promise<boolean> {
  return context
    .getClient({ apiVersion: API_VERSION })
    .fetch<boolean>('count(*[references($ref)][0...1]) > 0', { ref }, { perspective: 'published' });
}

const assetRef = (value: unknown) => (value as { asset?: { _ref?: string } } | undefined)?.asset?._ref;

/** Validatieregels voor één `image`- of `file`-veld. */
export function bestandsgrootte<
  R extends { custom: (fn: (value: any, context: ValidationContext) => Promise<CustomValidatorResult>) => any },
>(rule: R, opties: BestandsgrootteOpties = {}) {
  const { waarschuwing = 5, fout = 20, taal = 'nl' } = opties;
  const t = TEKSTEN[taal];

  const controle = (niveau: 'waarschuwing' | 'fout') => async (value: unknown, context: ValidationContext) => {
    const ref = assetRef(value);
    if (!ref) return true; // leeg, of nog aan het uploaden
    try {
      const asset = await zoekAsset(ref, context);
      if (!asset || asset.size <= Math.min(waarschuwing, fout) * MB) return true;

      const teGroot = asset.size > fout * MB;
      const inGebruik = teGroot && (await alGepubliceerd(ref, context));
      const blokkeert = teGroot && !inGebruik;
      if (blokkeert !== (niveau === 'fout')) return true;

      const mb = (asset.size / MB).toLocaleString(taal, { maximumFractionDigits: 1 });
      const type = asset.mimeType ?? '';
      const advies =
        type === 'image/gif'
          ? t.gif
          : type.startsWith('video/')
            ? t.video
            : type.startsWith('image/')
              ? t.beeld
              : t.bestand;
      return [blokkeert ? t.teGroot(mb, fout) : t.grootte(mb, waarschuwing), inGebruik && t.inGebruik, advies]
        .filter(Boolean)
        .join(' ');
    } catch {
      return true; // Geen verbinding mag publiceren nooit blokkeren.
    }
  };

  // Sanity bepaalt het niveau per regel, niet per melding: daarom twee regels.
  return [rule.custom(controle('fout')), rule.custom(controle('waarschuwing')).warning()];
}

/**
 * Zet de validatie op alle `image`- en `file`-velden in het schema, ook in objecten en lijsten.
 * Bestaande validatie op een veld blijft werken.
 */
export function metBestandsgrootte<T extends SchemaTypeDefinition>(types: T[], opties?: BestandsgrootteOpties): T[] {
  const verwerk = (type: any): any => {
    const nieuw = { ...type };
    if (Array.isArray(type.fields)) nieuw.fields = type.fields.map(verwerk);
    if (Array.isArray(type.of)) nieuw.of = type.of.map(verwerk);
    if (type.type === 'image' || type.type === 'file') {
      const bestaand = type.validation;
      nieuw.validation = (rule: any, context: any) => [
        ...[typeof bestaand === 'function' ? bestaand(rule, context) : bestaand].flat().filter(Boolean),
        ...bestandsgrootte(rule, opties),
      ];
    }
    return nieuw;
  };
  return types.map(verwerk);
}
