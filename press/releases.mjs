// Asks GitHub for the latest release of every project and keeps the answer in
// releases.json, so the coupons can be printed without the network.
//
//   node press/releases.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HOME, works } from './print.mjs';

const at = (dir) => join(dir, 'press/releases.json');

export const readReleases = (dir = HOME) => JSON.parse(readFileSync(at(dir), 'utf8'));
export const writeReleases = (releases, dir = HOME) => writeFileSync(at(dir), `${JSON.stringify(releases, null, 2)}\n`);

/** @param {(path: string) => Promise<any>} get  reads a path of api.github.com */
export async function fetchReleases(get) {
  const out = {};
  for (const { slug, repo } of works) {
    const { tag_name: version, published_at: date } = await get(`/repos/${repo}/releases/latest`);
    const { sha: commit } = await get(`/repos/${repo}/commits/${encodeURIComponent(version)}`);
    out[slug] = { version, date, commit };
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const get = async (path) => {
    const res = await fetch(`https://api.github.com${path}`, { headers: { accept: 'application/vnd.github+json' } });
    if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
    return res.json();
  };
  const releases = await fetchReleases(get);
  writeReleases(releases);
  console.table(releases);
}
