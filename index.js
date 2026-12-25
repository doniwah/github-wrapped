#!/usr/bin/env node
import { writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { findRepos, readCommits, userEmail } from './lib/git.js';
import { computeStats } from './lib/stats.js';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    year: { type: 'string', default: String(new Date().getFullYear()) },
    email: { type: 'string', multiple: true, default: [] },
  },
});

const repos = findRepos(positionals[0] || '.');
if (repos.length === 0) {
  console.error('Tidak ada repo Git di folder itu.');
  process.exit(1);
}

const emails = new Set(
  [...values.email.map((e) => e.toLowerCase()), ...repos.map(userEmail)].filter(Boolean),
);
if (emails.size === 0) {
  console.error('Email tidak ditemukan. Pakai --email kamu@contoh.com');
  process.exit(1);
}

// Map berdasarkan hash, supaya repo yang di-clone dua kali tidak terhitung ganda
const unique = new Map();
for (const repo of repos) {
  for (const c of readCommits(repo)) {
    if (emails.has(c.email) && c.date.startsWith(values.year)) unique.set(c.hash, c);
  }
}
if (unique.size === 0) {
  console.error(`Tidak ada commit kamu di tahun ${values.year}.`);
  process.exit(1);
}

const stats = { tahun: values.year, jumlahRepo: repos.length, ...computeStats([...unique.values()]) };
writeFileSync('stats.json', JSON.stringify(stats, null, 2));
console.log(stats);
console.log('Tersimpan di stats.json');
