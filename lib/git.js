import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const SKIP = new Set(['node_modules', 'vendor', 'dist', 'build']);

// Cari semua folder yang punya .git
export function findRepos(dir, depth = 4) {
  const root = resolve(dir);
  if (existsSync(join(root, '.git'))) return [root];
  if (depth === 0) return [];
  let entries;
  try {
    entries = readdirSync(root, { withFileTypes: true });
  } catch {
    return []; // folder tidak bisa dibaca
  }
  return entries
    .filter((e) => e.isDirectory() && !e.name.startsWith('.') && !SKIP.has(e.name))
    .flatMap((e) => findRepos(join(root, e.name), depth - 1));
}

function git(repo, args) {
  return execFileSync('git', ['-C', repo, ...args], {
    encoding: 'utf8',
    maxBuffer: 512 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'ignore'],
  });
}

export function userEmail(repo) {
  try {
    return git(repo, ['config', 'user.email']).trim().toLowerCase();
  } catch {
    return '';
  }
}

// File otomatis tidak dihitung sebagai baris kode
const GENERATED = /(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|composer\.lock|\.min\.(js|css))$/;

export function readCommits(repo) {
  let out;
  try {
    out = git(repo, ['log', '--branches', '--remotes', '--no-merges', '--numstat',
      '--format=%x1e%H%x1f%ae%x1f%aI%x1f%s']);
  } catch {
    return []; // repo rusak atau belum ada commit
  }
  return out.split('\x1e').slice(1).map((block) => {
    const [header, ...lines] = block.split('\n');
    const [hash, email, date, subject] = header.split('\x1f');
    let added = 0;
    let deleted = 0;
    for (const line of lines) {
      const [a, d, file] = line.split('\t');
      if (!file || a === '-' || GENERATED.test(file)) continue;
      added += Number(a);
      deleted += Number(d);
    }
    return { hash, email: email.toLowerCase(), date, subject, added, deleted };
  });
}
