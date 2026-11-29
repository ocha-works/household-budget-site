// あおぞら家計簿 — 提出用エントリーポイント
// リポジトリの app/ と screenshots/ を出力先へコピーし、
// vendor/makefun-frontend.ts の buildDossier で dossier.json を書く。
// 実行: MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
  app_path_max_bytes: 1000,
};

function copyEntryDir(name: string): void {
  const source = join(REPO_ROOT, name);
  const target = join(OUTPUT_DIR, name);
  if (!existsSync(source)) {
    throw new Error('missing directory in repository: ' + name);
  }
  cpSync(source, target, { recursive: true });
}

function main(): void {
  // 出力先ディレクトリ自体は消さない（マウントポイントだと削除できないため、
  // 中身だけを消して空にする）。
  mkdirSync(OUTPUT_DIR, { recursive: true });
  for (const entry of readdirSync(OUTPUT_DIR)) {
    rmSync(join(OUTPUT_DIR, entry), { recursive: true, force: true });
  }
  copyEntryDir('app');
  copyEntryDir('screenshots');
  const dossier = buildDossier(OUTPUT_DIR, DOSSIER_CAPS);
  const dossierPath = join(OUTPUT_DIR, 'dossier.json');
  writeFileSync(dossierPath, dossier);
  // 書き出した成果物が揃っていることを確かめてから終える。
  const written = readdirSync(OUTPUT_DIR);
  if (!written.includes('dossier.json') || !written.includes('app') || !written.includes('screenshots')) {
    throw new Error('output is incomplete: ' + written.join(', '));
  }
  const dossierBytes = statSync(dossierPath).size;
  const shotCount = readdirSync(join(OUTPUT_DIR, 'screenshots')).length;
  console.log('wrote ' + OUTPUT_DIR + ' (dossier.json ' + dossierBytes + ' bytes, ' + shotCount + ' screenshots)');
}

main();
