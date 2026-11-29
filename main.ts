// main.ts — hands this entry in (Node 22, standard library only).
// Copies game/ and screenshots/ from beside this file to
// $MAKEFUN_OUTPUT_DIR and writes /output/dossier.json with the vendored
// make.fun library. It throws when MAKEFUN_OUTPUT_DIR is unset, writes
// only inside that directory, never deletes anything, and never chmods a
// directory — only the dossier file, to 0644, inside a try/catch, because
// the grader runs as an unprivileged user on a root-owned /output.
// Both runs write identical bytes: the dossier is deterministic.
import { chmodSync, cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR;
if (!out) {
  throw new Error('main.ts: MAKEFUN_OUTPUT_DIR is not set (outside the grader it stands in for /output)');
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const dossierPath = join(out, 'dossier.json');
try {
  writeFileSync(dossierPath, buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
if (process.exitCode !== 1) {
  try {
    chmodSync(dossierPath, 0o644);
  } catch {
    // The file is written; a chmod failure must not fail the hand-in.
  }
}
