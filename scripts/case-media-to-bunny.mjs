// Zet losse mp4-links (Video Block "Direct URL") en zware GIF's op casepagina's om naar
// Bunny Stream. Zonder --write verandert er niets.
//
//   node scripts/case-media-to-bunny.mjs copy [--write]     video's kopiëren naar Bunny
//   node scripts/case-media-to-bunny.mjs convert [--write]  content koppelen aan Bunny
//   node scripts/case-media-to-bunny.mjs revert <bestand> [--write]
//
// convert en revert met --write vragen SANITY_API_TOKEN (Editor); geef die alleen in de
// terminal mee, niet in een bestand. Opnieuw draaien kan altijd: "[vimeo-<id>]" of
// "[sanity-<hash>]" in de Bunny-titel koppelt elke video aan de bron. Er wordt niets gewist.
//
// GIF's: een Image Block wordt een Video Block, een GIF in een Gallery Block wordt daar een
// video. Dat laatste alleen met --galleries, en pas als de code met `galleryVideo` live staat:
// oudere code slaat die items over.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { createClient } from '@sanity/client';

for (const file of ['.env.local', '.env']) {
  if (existsSync(file)) process.loadEnvFile(file);
}
const env = process.env;
const [command, ...args] = process.argv.slice(2);
const write = args.includes('--write');
const galleries = args.includes('--galleries') || command === 'copy';
const OUTPUT = '.bunny-migration'; // in .gitignore: bevat ongepubliceerde concepten

const DIRECT_SLUGS = [
  'beyond-plants-there-is-life',
  'visual-identity-refresh',
  'make-it-tiny-make-it-matter',
  'customer-benefit-campaign',
];
const GIF_SLUGS = ['intelligent-algorithms-2024', 'hacky-holidays'];

function stop(message) {
  console.error(message);
  process.exit(1);
}

const sanity = createClient({
  projectId: env.PUBLIC_SANITY_PROJECT_ID,
  dataset: env.PUBLIC_SANITY_DATASET,
  token: env.SANITY_API_READ_TOKEN,
  apiVersion: '2025-01-28',
  useCdn: false,
  perspective: 'raw', // ook concepten
});

function writer() {
  if (!env.SANITY_API_TOKEN) stop('SANITY_API_TOKEN (Editor) ontbreekt.');
  return sanity.withConfig({ token: env.SANITY_API_TOKEN });
}

async function bunny(path, body) {
  const response = await fetch(
    `https://video.bunnycdn.com/library/${env.BUNNY_STREAM_LIBRARY_ID}${path}`,
    {
      method: body ? 'POST' : 'GET',
      headers: {
        AccessKey: env.BUNNY_STREAM_API_KEY,
        'Content-Type': 'application/json',
      },
      body: body && JSON.stringify(body),
    },
  );
  const result = await response.json().catch(() => null);
  if (!response.ok || result?.success === false) {
    throw new Error(`Bunny ${response.status}: ${result?.message ?? ''}`);
  }
  return result;
}

/** Bunny-video's per bron; een geslaagde versie wint. */
async function copies() {
  const byTag = new Map();
  for (let page = 1; ; page++) {
    const result = await bunny(`/videos?page=${page}&itemsPerPage=100`);
    for (const video of result.items ?? []) {
      const tag = video.title.match(/\[((?:sanity|vimeo)-\w+)\]$/)?.[1];
      if (tag && byTag.get(tag)?.status !== 4) byTag.set(tag, video);
    }
    if (page * 100 >= (result.totalItems ?? 0)) return byTag;
  }
}

const gifHash = (image) =>
  image?.asset?._ref?.match(/^image-([0-9a-f]+)-\d+x\d+-gif$/)?.[1];

function gifSource(image, slug) {
  const hash = gifHash(image);
  return { tag: `sanity-${hash}`, name: image.alt || slug, isGif: true };
}

function directSource(block, slug) {
  // Links uit een embedcode bevatten soms &amp;; dan klopt de handtekening niet.
  const url = block.directUrl?.trim().replaceAll('&amp;', '&');
  const vimeo = url?.match(/\/playback\/(\d+)\//)?.[1];
  const file = url?.match(/cdn\.sanity\.io\/files\/.*\/([0-9a-f]+)\.\w+$/)?.[1];
  if (!vimeo && !file) return undefined;
  return {
    tag: vimeo ? `vimeo-${vimeo}` : `sanity-${file}`,
    name: `${slug} ${vimeo ?? file.slice(0, 8)}`,
    url,
  };
}

/** Per document: welke blokken worden wat. `build` krijgt de Bunny-video's. */
async function inventory() {
  const docs = await sanity.fetch(
    '*[_type == "work" && slug.current in $slugs] | order(_id)',
    { slugs: [...DIRECT_SLUGS, ...GIF_SLUGS] },
  );
  return docs.map((doc) => {
    const slug = doc.slug.current;
    const changes = [];
    const visit = (block, path) => {
      if (DIRECT_SLUGS.includes(slug) && block.videoType === 'direct') {
        const source = directSource(block, slug);
        if (!source) return;
        changes.push({
          path,
          value: block,
          sources: [source],
          build: ([video]) => ({ ...block, videoType: 'bunny', bunny: video }),
        });
      } else if (GIF_SLUGS.includes(slug) && gifHash(block.image)) {
        const [, w, h] = block.image.asset._ref.match(/-(\d+)x(\d+)-gif$/);
        changes.push({
          path,
          value: block,
          sources: [gifSource(block.image, slug)],
          build: ([video]) =>
            loop(block._key, video, block.image.alt, {
              size: block.size,
              ratio: w / h > 1.6 ? '16:9' : '3:2',
            }),
        });
      } else if (GIF_SLUGS.includes(slug) && block._type === 'galleryBlock') {
        for (const image of galleries ? (block.gallery ?? []) : []) {
          if (!gifHash(image)) continue;
          changes.push({
            path: `${path}.gallery[_key=="${image._key}"]`,
            value: image,
            sources: [gifSource(image, slug)],
            build: ([video]) => ({
              _key: image._key,
              _type: 'galleryVideo',
              video,
              alt: image.alt,
              ...(image.caption && { caption: image.caption }),
            }),
          });
        }
      }
    };
    // Een galerij heeft ook `columns`, maar dan als aantal.
    for (const block of doc.content ?? []) {
      const path = `content[_key=="${block._key}"]`;
      visit(block, path);
      for (const column of Array.isArray(block.columns) ? block.columns : []) {
        visit(column, `${path}.columns[_key=="${column._key}"]`);
      }
    }
    return { doc, slug, changes };
  });
}

/** Stille loop zonder bediening: wat een GIF ook was. */
function loop(_key, video, title, { size, ratio }) {
  return {
    _key,
    _type: 'videoBlock',
    videoType: 'bunny',
    bunny: video,
    title,
    size,
    ratio,
    autoplay: true,
    muted: true,
    loop: true,
    controls: false,
    autoscale: true,
    widget: false,
  };
}

function bunnyValue(video) {
  // Zelfde regel als bestMp4Height() in src/lib/bunny.ts
  const heights = (video.availableResolutions ?? '')
    .split(',')
    .map((resolution) => parseInt(resolution, 10))
    .filter((height) => height > 0 && height <= 1080);
  return {
    _type: 'bunnyVideo',
    videoId: video.guid,
    title: video.title.replace(/ \[[^\]]+\]$/, ''),
    status: 'ready',
    width: video.width,
    height: video.height,
    duration: video.length,
    ...(video.hasMP4Fallback &&
      heights.length && { mp4Height: Math.max(...heights) }),
  };
}

function save(name, data) {
  mkdirSync(OUTPUT, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const path = `${OUTPUT}/${name}-${stamp}.json`;
  writeFileSync(path, JSON.stringify(data, null, 2));
  return path;
}

async function copy() {
  const [documents, videos] = await Promise.all([inventory(), copies()]);
  const sources = new Map();
  for (const { changes } of documents) {
    for (const source of changes.flatMap((change) => change.sources)) {
      sources.set(source.tag, source);
    }
  }
  for (const { tag, name, url, isGif } of sources.values()) {
    const video = videos.get(tag);
    if (video) {
      console.log(`${tag}: in Bunny, status ${video.status} (4 = klaar)`);
    } else if (isGif) {
      // Zelf naar mp4 omzetten en met deze tag in de titel uploaden.
      console.log(`${tag}: GIF, nog niet in Bunny (${name})`);
    } else if (!write) {
      console.log(`${tag}: te kopiëren (${name})`);
    } else {
      await bunny('/videos/fetch', { url, title: `${name} [${tag}]` });
      console.log(`${tag}: aangeboden`);
    }
  }
}

async function convert() {
  const [documents, videos] = await Promise.all([inventory(), copies()]);
  const plan = [];
  let missing = 0;
  for (const { doc, slug, changes } of documents) {
    const ready = [];
    for (const { path, value, sources, build } of changes) {
      const found = sources.map(({ tag }) => videos.get(tag));
      if (found.some((video) => video?.status !== 4)) {
        missing++;
        console.log(`  niet klaar in Bunny: ${sources.map((s) => s.tag)}`);
        continue;
      }
      ready.push({ path, value, after: build(found.map(bunnyValue)) });
    }
    console.log(`${doc._id} • ${slug} • ${ready.length} blok(ken)`);
    if (ready.length) plan.push({ doc, changes: ready });
  }
  if (missing) stop(`${missing} blok(ken) niet klaar; niets gewijzigd.`);
  if (!plan.length) return console.log('Niets om te zetten.');
  if (!write) {
    console.log(`Plan: ${save('case-plan', plan)}`);
    return console.log('Niets gewijzigd. Voer uit met --write.');
  }
  const client = writer();
  console.log(`Back-up: ${save('case-backup', plan)}`);
  // Eén transactie: alles of niets. ifRevisionId stopt als iemand intussen iets wijzigde.
  const transaction = client.transaction();
  for (const { doc, changes } of plan) {
    transaction.patch(doc._id, (patch) =>
      patch
        .ifRevisionId(doc._rev)
        .set(Object.fromEntries(changes.map((c) => [c.path, c.after]))),
    );
  }
  await transaction.commit();
  console.log('Omgezet.');
}

function valueAt(doc, path) {
  return [...path.matchAll(/\[_key=="([^"]+)"\]|([^.[\]]+)/g)].reduce(
    (value, [, key, name]) =>
      key ? value?.find?.((item) => item._key === key) : value?.[name],
    doc,
  );
}

/** Zet alleen terug wat sindsdien niet is aangepast. */
async function revert() {
  const file = args.find((arg) => !arg.startsWith('--'));
  if (!file || !existsSync(file)) stop('Geef het back-upbestand mee.');
  const transaction = (write ? writer() : sanity).transaction();
  let count = 0;
  for (const { doc, changes } of JSON.parse(readFileSync(file, 'utf8'))) {
    const current = await sanity.getDocument(doc._id);
    const same = changes.filter(
      ({ path, after }) =>
        current && isDeepStrictEqual(valueAt(current, path), after),
    );
    console.log(`${doc._id}: ${same.length} van ${changes.length} terug`);
    if (!same.length) continue;
    count += same.length;
    transaction.patch(doc._id, (patch) =>
      patch
        .ifRevisionId(current._rev)
        .set(Object.fromEntries(same.map((c) => [c.path, c.value]))),
    );
  }
  if (!write) return console.log(`${count} blokken. Voer uit met --write.`);
  if (count) await transaction.commit();
  console.log(`${count} blokken teruggezet.`);
}

const commands = { copy, convert, revert };
if (!commands[command]) stop('Gebruik: copy, convert of revert.');
await commands[command]().catch((error) => stop(error.message));
