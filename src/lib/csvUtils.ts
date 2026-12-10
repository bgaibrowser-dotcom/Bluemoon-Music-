import type { LicenseStatus, Song } from '../types/music.ts';

const CSV_HEADERS = [
  'id',
  'title',
  'artist',
  'album',
  'language',
  'genre',
  'category',
  'durationSec',
  'releaseDate',
  'artworkUrl',
  'audioUrl',
  'copyrightOwner',
  'licenseStatus',
  'isFeatured',
  'isTrending',
  'isActive',
] as const;

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportSongsToCsv(songs: Song[]): string {
  const headerLine = CSV_HEADERS.join(',');
  const rows = songs.map((song) =>
    CSV_HEADERS.map((key) => escapeCsvCell(song[key as keyof Song])).join(','),
  );
  return [headerLine, ...rows].join('\n');
}

export function downloadCsvFile(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        result.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
  }
  result.push(current.trim());
  return result;
}

const VALID_LICENSES: LicenseStatus[] = [
  'verified_cc',
  'public_domain',
  'original_licensed',
  'pending_review',
];

export function parseSongsFromCsv(csvText: string): { songs: Song[]; errors: string[] } {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .filter((l) => l.trim().length > 0);

  if (lines.length < 2) {
    return { songs: [], errors: ['CSV file must contain a header row and at least one track row.'] };
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const idx = (name: string) => headers.indexOf(name.toLowerCase());

  if (idx('title') === -1 || idx('artist') === -1 || idx('copyrightowner') === -1) {
    return {
      songs: [],
      errors: ['CSV must include at least "title", "artist", and "copyrightOwner" columns.'],
    };
  }

  const songs: Song[] = [];
  const errors: string[] = [];

  for (let r = 1; r < lines.length; r++) {
    const cols = parseCsvLine(lines[r]);
    const get = (name: string, fallback = '') => {
      const i = idx(name);
      return i >= 0 && cols[i] !== undefined ? cols[i] : fallback;
    };

    const title = get('title');
    const artist = get('artist');
    const copyrightOwner = get('copyrightOwner');
    if (!title || !artist || !copyrightOwner) {
      errors.push(`Row ${r + 1}: Missing required title, artist, or copyrightOwner.`);
      continue;
    }

    const rawId = get('id') || `bm_csv_${Date.now()}_${r}`;
    const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
    const rawLicense = get('licenseStatus', 'verified_cc') as LicenseStatus;
    const licenseStatus: LicenseStatus = VALID_LICENSES.includes(rawLicense)
      ? rawLicense
      : 'pending_review';
    const durationNum = parseInt(get('durationSec', '210'), 10);

    songs.push({
      id: safeId,
      title: title.slice(0, 200),
      artist: artist.slice(0, 200),
      album: (get('album') || `${title} Single`).slice(0, 200),
      language: (get('language') || 'Assamese').slice(0, 64),
      genre: (get('genre') || 'Acoustic').slice(0, 64),
      category: (get('category') || 'Music').slice(0, 64),
      durationSec: Number.isFinite(durationNum) && durationNum > 0 ? durationNum : 210,
      releaseDate: get('releaseDate') || '2026-01-15',
      artworkUrl: get('artworkUrl'),
      audioUrl: get('audioUrl') || `bluemoon://synth/${safeId}`,
      lyrics: get('lyrics'),
      copyrightOwner: copyrightOwner.slice(0, 200),
      licenseStatus,
      isFeatured: get('isFeatured').toLowerCase() === 'true',
      isTrending: get('isTrending').toLowerCase() === 'true',
      isActive: get('isActive').toLowerCase() !== 'false' && licenseStatus !== 'pending_review',
      playCount: 0,
      source: 'cloud',
    });
  }

  return { songs, errors };
}
