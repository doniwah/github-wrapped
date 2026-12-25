const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const ABAIKAN = new Set(['the', 'and', 'for', 'to', 'of', 'in', 'on', 'a', 'dan', 'di', 'ke', 'yang', 'untuk', 'with', 'from']);
const PANIK = /\b(fix|hotfix|urgent|bug|error|revert|darurat|tolong)\b|!{2,}/i;

const maxIndex = (arr) => arr.indexOf(Math.max(...arr));

function longestStreak(days) {
  let best = 0;
  let current = 0;
  let previous = null;
  for (const day of [...days].sort()) {
    const time = Date.parse(day);
    current = previous !== null && time - previous === 86_400_000 ? current + 1 : 1;
    best = Math.max(best, current);
    previous = time;
  }
  return best;
}

function panicScore(c) {
  if (!PANIK.test(c.subject)) return 0;
  const hour = Number(c.date.slice(11, 13));
  let score = 1;
  if (hour < 5 || hour >= 23) score += 3;
  score += (c.subject.match(/!/g) || []).length;
  if (/urgent|hotfix|darurat|tolong/i.test(c.subject)) score += 2;
  return score;
}

export function computeStats(commits) {
  const hours = Array(24).fill(0);
  const weekdays = Array(7).fill(0);
  const days = new Set();
  const words = new Map();
  let added = 0;
  let deleted = 0;
  let panic = null;
  let panicBest = 0;

  for (const c of commits) {
    // Ambil jam dan tanggal apa adanya, sesuai zona waktu saat commit dibuat
    const day = c.date.slice(0, 10);
    hours[Number(c.date.slice(11, 13))]++;
    weekdays[new Date(day).getUTCDay()]++;
    days.add(day);
    added += c.added;
    deleted += c.deleted;

    for (const word of c.subject.toLowerCase().match(/[a-z]{3,}/g) || []) {
      if (!ABAIKAN.has(word)) words.set(word, (words.get(word) || 0) + 1);
    }

    const score = panicScore(c);
    if (score > panicBest) {
      panicBest = score;
      panic = { subject: c.subject, date: c.date };
    }
  }

  return {
    totalCommit: commits.length,
    barisDitambah: added,
    barisDihapus: deleted,
    hariAktif: days.size,
    streakTerpanjang: longestStreak(days),
    jamFavorit: maxIndex(hours),
    hariFavorit: HARI[maxIndex(weekdays)],
    kataFavorit: [...words].sort((a, b) => b[1] - a[1]).slice(0, 5),
    commitPalingPanik: panic,
    perJam: hours,
  };
}
