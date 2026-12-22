// Zet de oude Sanity-video's (Video Block "Upload (legacy)" en kaartvideo's met een
// cdn.sanity.io-link) om naar Bunny Stream. Zonder --write verandert er niets.
//
//   node scripts/migrate-videos-to-bunny.mjs status            stand van zaken
//   node scripts/migrate-videos-to-bunny.mjs copy [--write]    video's kopiëren naar Bunny
//   node scripts/migrate-videos-to-bunny.mjs convert [--write] content koppelen aan Bunny
//   node scripts/migrate-videos-to-bunny.mjs revert <bestand> [--write]
//   node scripts/migrate-videos-to-bunny.mjs cleanup [--write] omgezette bestanden uit Sanity wissen
//
// --limit=1 beperkt copy tot zoveel video's, --doc=<id> beperkt convert tot één document.
// Variabelen uit .env en .env.local. `convert`, `revert` en `cleanup` met --write
// vragen SANITY_API_TOKEN (Editor); geef die alleen in de terminal mee, niet in een bestand.
//
// Opnieuw draaien kan altijd: "[sanity-<hash>]" in de Bunny-titel koppelt elke video
// aan het Sanity-bestand. Alleen `cleanup` verwijdert iets, en dat is definitief: `revert`
// werkt daarna niet meer. Het origineel staat dan alleen nog in Bunny.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { createClient } from '@sanity/client';

for (const file of ['.env.local', '.env']) {
  if (existsSync(file)) process.loadEnvFile(file);
}
const env = process.env;
const [command = 'status', ...args] = process.argv.slice(2);
const write = args.includes('--write');
const option = (name) =>
  args.find((arg) => arg.startsWith(`--${name}=`))?.slice(name.length + 3);

const OUTPUT = '.bunny-migration'; // in .gitignore: bevat ongepubliceerde concepten
const LIVE_SITE = env.LIVE_SITE ?? 'https://narwalcreative.netlify.app';
const HOST = env.BUNNY_STREAM_CDN_HOSTNAME?.trim()
  .replace(/^https?:\/\//, '')
  .replace(/\/.*$/, '');

function stop(message) {
  console.error(message);
  process.exit(1);
}

for (const name of [
  'PUBLIC_SANITY_PROJECT_ID',
  'PUBLIC_SANITY_DATASET',
  'SANITY_API_READ_TOKEN',
  'BUNNY_STREAM_LIBRARY_ID',
  'BUNNY_STREAM_API_KEY',
  'BUNNY_STREAM_CDN_HOSTNAME',
]) {
  if (!env[name]) stop(`${name} ontbreekt.`);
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
    const error = new Error(
      `Bunny ${response.status}: ${result?.message ?? response.statusText}`,
    );
    error.status = response.status;
    throw error;
  }
  return result;
}

// --- Inventaris ---------------------------------------------------------------

/** Alle plekken in één document die nog naar een Sanity-video wijzen. */
function findUses(doc, filesById, filesByUrl) {
  const uses = [];
  const walk = (value, path) => {
    if (Array.isArray(value)) {
      value.forEach((item, index) =>
        walk(item, `${path}[${item?._key ? `_key=="${item._key}"` : index}]`),
      );
      return;
    }
    if (!value || typeof value !== 'object') return;

    if (
      value._type === 'videoBlock' &&
      (value.videoType ?? 'upload') === 'upload'
    ) {
      const file = filesById.get(value.videoFile?.asset?._ref);
      if (file) uses.push({ kind: 'block', path, file, block: value });
    }
    for (const [key, child] of Object.entries(value)) {
      const childPath = path ? `${path}.${key}` : key;
      if (childPath === 'thumbnail.video' && typeof child === 'string') {
        const file = filesByUrl.get(child.split('?')[0]);
        if (file)
          uses.push({ kind: 'card', path: childPath, file, url: child });
      }
      walk(child, childPath);
    }
  };
  walk(doc, '');
  return uses;
}

const hashOf = (file) => file._id.split('-')[1];

async function inventory() {
  const { docs, files } = await sanity.fetch(`{
    "docs": *[!(_id in path("_.**")) && !(_type match "sanity.*") && !(_type match "system.*")],
    "files": *[_type == "sanity.fileAsset" && mimeType match "video*"]{
      _id, url, size, originalFilename
    }
  }`);
  const filesById = new Map(files.map((file) => [file._id, file]));
  const filesByUrl = new Map(files.map((file) => [file.url, file]));
  const documents = docs
    .map((doc) => ({ doc, uses: findUses(doc, filesById, filesByUrl) }))
    .filter(({ uses }) => uses.length);
  const needed = new Map();
  for (const { uses } of documents) {
    for (const { file } of uses) needed.set(file._id, file);
  }
  return { documents, files: [...needed.values()] };
}

/** Bunny-video's per Sanity-bestand. Een geslaagde versie wint van een mislukte. */
async function copies() {
  const byHash = new Map();
  for (let page = 1; ; page++) {
    const result = await bunny(`/videos?page=${page}&itemsPerPage=100`);
    for (const video of result.items ?? []) {
      const hash = video.title.match(/\[sanity-([0-9a-f]+)\]$/)?.[1];
      if (!hash) continue;
      const current = byHash.get(hash);
      if (!current || isFailed(current) || isReady(video)) {
        byHash.set(hash, video);
      }
    }
    if (page * 100 >= (result.totalItems ?? 0)) return byHash;
  }
}

const isReady = (video) => video?.status === 4;
const isFailed = (video) => video?.status === 5 || video?.status === 6;

// Zelfde regel als bestMp4Height() in src/lib/bunny.ts, met een eigen maximum.
function mp4Height(video, max = 1080) {
  if (!video.hasMP4Fallback) return undefined;
  const heights = (video.availableResolutions ?? '')
    .split(',')
    .map((resolution) => parseInt(resolution, 10))
    .filter((height) => height > 0 && height <= max);
  return heights.length ? Math.max(...heights) : undefined;
}

const mb = (files) =>
  `${Math.round(files.reduce((sum, file) => sum + file.size, 0) / 1e6)} MB`;

const nameOf = (file) =>
  (file.originalFilename ?? hashOf(file)).replace(/\.[^.]+$/, '');

// --- Opdrachten ---------------------------------------------------------------

async function status() {
  const [{ documents, files }, videos] = await Promise.all([
    inventory(),
    copies(),
  ]);
  const uses = documents.flatMap((entry) => entry.uses);
  const found = files.map((file) => videos.get(hashOf(file)));
  console.log(
    `Documenten:        ${documents.length} (concepten apart geteld)`,
  );
  console.log(
    `Video Blocks:      ${uses.filter((u) => u.kind === 'block').length}`,
  );
  console.log(
    `Kaartvideo's:      ${uses.filter((u) => u.kind === 'card').length}`,
  );
  console.log(`Unieke bestanden:  ${files.length} (${mb(files)})`);
  console.log(`In Bunny klaar:    ${found.filter(isReady).length}`);
  console.log(`In Bunny mislukt:  ${found.filter(isFailed).length}`);
  console.log(
    `In Bunny bezig:    ${found.filter((v) => v && !isReady(v) && !isFailed(v)).length}`,
  );
}

async function copy() {
  const [{ files }, videos] = await Promise.all([inventory(), copies()]);
  const todo = files
    .filter((file) => {
      const video = videos.get(hashOf(file));
      return !video || isFailed(video);
    })
    .sort((a, b) => a.size - b.size) // klein eerst: een fout kost dan weinig
    .slice(0, Number(option('limit')) || undefined);

  console.log(`${todo.length} video's te kopiëren (${mb(todo)}).`);
  for (const file of todo) console.log(`- ${nameOf(file)} (${mb([file])})`);
  if (!write || !todo.length) return;

  for (const [index, file] of todo.entries()) {
    const title = `${nameOf(file).slice(0, 150)} [sanity-${hashOf(file)}]`;
    for (let attempt = 1; ; attempt++) {
      try {
        // Bunny haalt het bestand zelf op bij Sanity.
        await bunny('/videos/fetch', { url: file.url, title });
        break;
      } catch (error) {
        // 429 = wachtrij vol. Andere fouten niet herhalen: dat geeft dubbele video's.
        if (error.status !== 429 || attempt === 10) throw error;
        await sleep(15_000);
      }
    }
    console.log(`${index + 1}/${todo.length} aangeboden: ${nameOf(file)}`);
  }
  console.log(
    'Bunny verwerkt de video\'s nu. Volg het met de opdracht "status".',
  );
}

/** Kent de live site Bunny al? Anders zijn omgezette video's daar leeg. */
async function assertLiveSiteReady() {
  const response = await fetch(`${LIVE_SITE}/api/bunny/videos`);
  if (response.status !== 401) {
    stop(
      `${LIVE_SITE} ondersteunt Bunny nog niet (${response.status}). Zet eerst de code live.`,
    );
  }
}

function save(name, data) {
  mkdirSync(OUTPUT, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const path = `${OUTPUT}/${name}-${stamp}.json`;
  writeFileSync(path, JSON.stringify(data, null, 2));
  return path;
}

async function convert() {
  const [{ documents }, videos] = await Promise.all([inventory(), copies()]);
  const only = option('doc');
  const changes = [];
  let skipped = 0;

  for (const { doc, uses } of documents) {
    if (only && doc._id !== only) continue;
    const set = {};
    const before = [];
    for (const { kind, path, file, block, url } of uses) {
      const video = videos.get(hashOf(file));
      // Kaarten zijn klein en gebruiken een gewone mp4: 720p is genoeg.
      const cardHeight = video && mp4Height(video, 720);
      if (!isReady(video) || (kind === 'card' && !cardHeight)) {
        skipped++;
        console.log(`  overgeslagen, niet klaar in Bunny: ${nameOf(file)}`);
        continue;
      }
      if (kind === 'card') {
        set[path] = `https://${HOST}/${video.guid}/play_${cardHeight}p.mp4`;
        before.push({ kind, path, url, after: set[path] });
      } else {
        const height = mp4Height(video);
        set[`${path}.videoType`] = 'bunny';
        set[`${path}.bunny`] = {
          _type: 'bunnyVideo',
          videoId: video.guid,
          title: nameOf(file),
          status: 'ready',
          width: video.width,
          height: video.height,
          duration: video.length,
          ...(height && { mp4Height: height }),
        };
        before.push({
          kind,
          path,
          videoType: block.videoType,
          after: video.guid,
        });
      }
    }
    if (!before.length) continue;
    changes.push({ doc, set, before });
    console.log(
      `${doc._id} • ${doc.title ?? doc._type} • ${before.length} video('s)`,
    );
  }

  const total = changes.reduce((sum, change) => sum + change.before.length, 0);
  console.log(
    `${total} video's in ${changes.length} documenten, ${skipped} overgeslagen.`,
  );
  if (!changes.length) return;
  if (!write) {
    console.log(
      `Overzicht: ${save(
        'plan',
        changes.map(({ doc, set }) => ({ id: doc._id, set })),
      )}`,
    );
    console.log('Niets gewijzigd. Voer uit met --write.');
    return;
  }

  const client = writer();
  await assertLiveSiteReady();
  const backup = save(
    'backup',
    changes.map(({ doc, before }) => ({ doc, before })),
  );
  console.log(`Back-up: ${backup}`);
  // Eén transactie: alles of niets. ifRevisionId stopt als iemand intussen iets wijzigde.
  const transaction = client.transaction();
  for (const { doc, set } of changes) {
    transaction.patch(doc._id, (patch) =>
      patch.ifRevisionId(doc._rev).set(set),
    );
  }
  await transaction.commit({ visibility: 'async' });
  console.log('Omgezet.');
}

/** Leest een pad uit findUses(), bv. content[_key=="a"].columns[0]. */
function valueAt(doc, path) {
  return [...path.matchAll(/\[_key=="([^"]+)"\]|\[(\d+)\]|([^.[\]]+)/g)].reduce(
    (value, [, key, index, name]) =>
      key ? value?.find?.((item) => item._key === key) : value?.[index ?? name],
    doc,
  );
}

/** Zet alleen terug wat dit script wijzigde en sindsdien niet is aangepast. */
async function revert() {
  const file = args.find((arg) => !arg.startsWith('--'));
  if (!file || !existsSync(file)) stop('Geef het back-upbestand mee.');
  const entries = JSON.parse(readFileSync(file, 'utf8'));
  const transaction = (write ? writer() : sanity).transaction();
  let count = 0;

  for (const { doc, before } of entries) {
    const current = await sanity.getDocument(doc._id);
    const same = before.filter(({ kind, path, after }) => {
      const value = current && valueAt(current, path);
      return (kind === 'card' ? value : value?.bunny?.videoId) === after;
    });
    console.log(
      `${doc._id}: ${same.length} van ${before.length} terug te zetten`,
    );
    if (!same.length) continue;
    count += same.length;
    const set = {};
    for (const change of same) {
      if (change.kind === 'card') set[change.path] = change.url;
      else set[`${change.path}.videoType`] = change.videoType ?? 'upload';
    }
    const unset = same
      .filter((change) => change.kind === 'block')
      .map((change) => `${change.path}.bunny`);
    transaction.patch(doc._id, (patch) => {
      const next = patch.ifRevisionId(current._rev).set(set);
      return unset.length ? next.unset(unset) : next;
    });
  }
  if (!write) return console.log(`${count} video's. Voer uit met --write.`);
  if (count) await transaction.commit({ visibility: 'async' });
  console.log(`${count} video's teruggezet.`);
}

async function sha256(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Sanity ${response.status}: ${url}`);
  const hash = createHash('sha256');
  for await (const chunk of response.body) hash.update(chunk);
  return hash.digest('hex');
}

/**
 * Wist Sanity-video's waarvan het origineel in Bunny staat en die nergens meer
 * worden getoond. Haalt eerst de ongebruikte `videoFile`-verwijzingen weg.
 */
async function cleanup() {
  const [{ docs, files }, videos] = await Promise.all([
    sanity.fetch(`{
      "docs": *[!(_id in path("_.**")) && !(_type match "sanity.*") && !(_type match "system.*")],
      "files": *[_type == "sanity.fileAsset" && mimeType match "video*"]{
        _id, url, size, originalFilename
      }
    }`),
    copies(),
  ]);

  // Bunny bewaart de SHA-256 van het origineel: alleen exact gelijke bestanden tellen.
  const candidates = [];
  const queue = files.filter((file) => isReady(videos.get(hashOf(file))));
  const check = async () => {
    for (let file = queue.shift(); file; file = queue.shift()) {
      const { hasOriginal, originalHash } = await bunny(
        `/videos/${videos.get(hashOf(file)).guid}`,
      );
      if (
        hasOriginal &&
        (await sha256(file.url)) === originalHash?.toLowerCase()
      ) {
        candidates.push(file);
      } else {
        console.log(
          `  blijft staan, origineel in Bunny wijkt af: ${nameOf(file)}`,
        );
      }
    }
  };
  await Promise.all(Array.from({ length: 6 }, check));

  const byId = new Map(candidates.map((file) => [file._id, file]));
  const blocked = new Set();
  const patches = [];
  for (const doc of docs) {
    const unset = [];
    const walk = (value, path) => {
      if (typeof value === 'string') {
        // Elke andere vermelding (kaartvideo, link, verwijzing) houdt het bestand vast.
        for (const file of candidates) {
          if (value === file._id || value.includes(file.url)) {
            blocked.add(file._id);
          }
        }
        return;
      }
      if (!value || typeof value !== 'object') return;
      if (Array.isArray(value)) {
        value.forEach((item, index) =>
          walk(item, `${path}[${item?._key ? `_key=="${item._key}"` : index}]`),
        );
        return;
      }
      for (const [key, child] of Object.entries(value)) {
        const childPath = path ? `${path}.${key}` : key;
        const converted =
          key === 'videoFile' &&
          value._type === 'videoBlock' &&
          value.videoType === 'bunny' &&
          value.bunny?.videoId;
        if (converted && byId.has(child?.asset?._ref)) {
          unset.push({ path: childPath, id: child.asset._ref });
        } else {
          walk(child, childPath);
        }
      }
    };
    walk(doc, '');
    if (unset.length) patches.push({ doc, unset });
  }

  const remove = candidates.filter((file) => !blocked.has(file._id));
  const removable = new Set(remove.map((file) => file._id));
  for (const file of remove) console.log(`- ${nameOf(file)} (${mb([file])})`);
  for (const id of blocked) {
    console.log(`  blijft staan, nog in gebruik: ${nameOf(byId.get(id))}`);
  }
  console.log(
    `${remove.length} van ${files.length} video's te wissen (${mb(remove)}).`,
  );
  if (!remove.length) return;
  if (!write) return console.log('Niets gewijzigd. Voer uit met --write.');

  const client = writer();
  console.log(
    `Back-up: ${save('cleanup', { documents: patches.map(({ doc }) => doc), files: remove })}`,
  );
  // Eén transactie: Sanity weigert het geheel als een bestand toch nog in gebruik is.
  const transaction = client.transaction();
  for (const { doc, unset } of patches) {
    const paths = unset
      .filter(({ id }) => removable.has(id))
      .map(({ path }) => path);
    if (!paths.length) continue;
    transaction.patch(doc._id, (patch) =>
      patch.ifRevisionId(doc._rev).unset(paths),
    );
  }
  for (const file of remove) transaction.delete(file._id);
  await transaction.commit({ visibility: 'async' });
  console.log(`${remove.length} video's gewist uit Sanity.`);
}

const commands = { status, copy, convert, revert, cleanup };
if (!commands[command]) stop(`Onbekende opdracht: ${command}`);
await commands[command]().catch((error) => stop(error.message));
