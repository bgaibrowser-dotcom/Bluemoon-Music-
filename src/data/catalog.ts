import type { Album, Artist, LicenseStatus, Song, TaxonomyItem } from '../types/music.ts';

export const HERO_BANNER_IMAGE = '/src/assets/images/hero_bluemoon_stage_1796920716335.jpg';

export const GENERATED_COVERS = [
  '/src/assets/images/cover_brahmaputra_mist_1796920717677.jpg',
  '/src/assets/images/cover_midnight_raga_1796920715189.jpg',
  '/src/assets/images/cover_nocturne_synth_1796920715378.jpg',
  '/src/assets/images/cover_sacred_dawn_1796920714544.jpg',
];

interface SeedBucket {
  language: string;
  genre: string;
  category: string;
  count: number;
  artists: string[];
  albums: string[];
  titlePrefixes: string[];
  titleSuffixes: string[];
  licenseStatus: LicenseStatus;
  copyrightOwner: string;
  coverIndex: number;
  lyricsTemplate?: string;
}

const BUCKETS: SeedBucket[] = [
  {
    language: 'Assamese',
    genre: 'Folk & Bihu',
    category: 'Music',
    count: 90,
    artists: ['Rupam Baruah', 'Dipannita Kalita', 'Anirban Gogoi', 'Mitali Saikia', 'Bhaskar Hazarika', 'Pranami Bora'],
    albums: ['Brahmaputra Mist', 'Kopou Phool Echoes', 'Hojai Twilight Sessions', 'Majuli River Songs', 'Rongali Rhythms'],
    titlePrefixes: ['Kopou', 'Luit', 'Xunali', 'Dihing', 'Monai', 'Borluit', 'Joonak', 'Akash', 'Rongali', 'Kaxori'],
    titleSuffixes: ['Sur', 'Raati', 'Gaan', 'Bihu', 'Dhun', 'Nodi', 'Botaah', 'Jonaki', 'Prabhat', 'Maya'],
    licenseStatus: 'original_licensed',
    copyrightOwner: 'BLUEMOON CK ENTERPRISES (Original)',
    coverIndex: 0,
    lyricsTemplate:
      'Luitore parote joonak naamile,\nBotaahot baaje xunali sur.\nHojai r aakashot neela junali,\nHridoyot baaje morom bur.\n\n(Authorized Original Folk Lyric — BLUEMOON CK ENTERPRISES)',
  },
  {
    language: 'Hindi',
    genre: 'Indie & Classical',
    category: 'Music',
    count: 90,
    artists: ['Aarav Deshmukh', 'Meera Kulkarni', 'Kabir Vashisht', 'Niharika Sen', 'Rohan Chaturvedi', 'Zoya Qureshi'],
    albums: ['Chandni Nocturne', 'Yaman After Midnight', 'Shaam-e-Hojai', 'Sitara Acoustic', 'Monsoon Letters'],
    titlePrefixes: ['Raat', 'Chand', 'Khamosh', 'Safar', 'Baarish', 'Neel', 'Sargam', 'Shaam', 'Dhoop', 'Aasmaan'],
    titleSuffixes: ['Raag', 'Safar', 'Geet', 'Khayal', 'Nazar', 'Tarana', 'Dhun', 'Peher', 'Kinaray', 'Sada'],
    licenseStatus: 'verified_cc',
    copyrightOwner: 'Independent Commons Collective (CC-BY-4.0)',
    coverIndex: 1,
    lyricsTemplate:
      'Shaam dhalay jab neele aasmaan mein,\nEk dhun gungunaaye dil ke jahaan mein.\nChalti hawaayein keh jaayein raaz,\nHar ek saans mein hai ek naya saaz.\n\n(Authorized CC-BY-4.0 Lyric Sheet)',
  },
  {
    language: 'English',
    genre: 'Electronic & Indie',
    category: 'Music',
    count: 90,
    artists: ['Elena Vance', 'Julian Mercer', 'Clara Thorne', 'Soren Lindqvist', 'Maya Lin', 'Devon Brooks'],
    albums: ['Lunar Telemetry', 'Velvet Horizon', 'Nocturne Architecture', 'Glass Meridian', 'Static Bloom'],
    titlePrefixes: ['Midnight', 'Silver', 'Velvet', 'Quiet', 'Indigo', 'Northern', 'Paper', 'Lunar', 'Coastal', 'Amber'],
    titleSuffixes: ['Signal', 'Drift', 'Horizon', 'Echo', 'Prelude', 'Harbor', 'Static', 'Orbit', 'Window', 'Pulse'],
    licenseStatus: 'verified_cc',
    copyrightOwner: 'BLUEMOON Global Commons (CC-BY-4.0)',
    coverIndex: 2,
    lyricsTemplate:
      'Under silver light we trace the quiet line,\nEvery steady pulse aligns in moonlit time.\nHold the frequency until the morning breaks,\nEvery silent room remembers what it makes.',
  },
  {
    language: 'Bengali',
    genre: 'Folk & Acoustic',
    category: 'Music',
    count: 65,
    artists: ['Soumyadeep Roy', 'Ananya Chatterjee', 'Ritwik Bose', 'Debolina Mukherjee', 'Subhamita Das'],
    albums: ['Padma Twilight', 'Baul Winds', 'Shantiniketan Dusk', 'Meghla Diner Gaan'],
    titlePrefixes: ['Megh', 'Akash', 'Nodi', 'Banshi', 'Shrabon', 'Jochona', 'Bhorer', 'Moner', 'Brishti', 'Kuhu'],
    titleSuffixes: ['Gaan', 'Sur', 'Poth', 'Alo', 'Chaya', 'Bela', 'Kotha', 'Taal', 'Raat', 'Swapno'],
    licenseStatus: 'public_domain',
    copyrightOwner: 'Public Domain Heritage Archive',
    coverIndex: 0,
    lyricsTemplate:
      'Akasher neel chhuye jaay meghla diner gaan,\nNodi r dheu e bheshe chole moner abhijaan.',
  },
  {
    language: 'Other Indian',
    genre: 'Regional Heritage',
    category: 'Music',
    count: 75,
    artists: ['Karthik Subramanian', 'Harpreet Gill', 'Devika Nair', 'Bimal Basumatary', 'Priya Deshpande'],
    albums: ['Deccan Strings', 'Bodo Harvest Songs', 'Carnatic Dawn', 'Five Rivers Acoustic', 'Karbi Hills'],
    titlePrefixes: ['Kaveri', 'Sutlej', 'Malabar', 'Sona', 'Vasantha', 'Dhol', 'Neela', 'Konkan', 'Ziro', 'Manas'],
    titleSuffixes: ['Raga', 'Laya', 'Harvest', 'Breeze', 'Chant', 'Ballad', 'River', 'Dawn', 'Melody', 'Song'],
    licenseStatus: 'verified_cc',
    copyrightOwner: 'Regional Open Sound Archive (CC-BY-4.0)',
    coverIndex: 1,
  },
  {
    language: 'International',
    genre: 'World Acoustic',
    category: 'Music',
    count: 65,
    artists: ['Kenji Takahashi', 'Amara Diallo', 'Mateo Silva', 'Freja Holm', 'Aoife Murphy'],
    albums: ['Kyoto Rain', 'Kora Resonance', 'Andean Mist', 'Fjord Echoes', 'Dublin Sessions'],
    titlePrefixes: ['Sakura', 'Sahel', 'Fjord', 'Solstice', 'Celtic', 'Lisbon', 'Atlas', 'Aurora', 'Steppe', 'Pacific'],
    titleSuffixes: ['Waltz', 'Koto', 'Passage', 'Breeze', 'Nocturne', 'Strings', 'Horizon', 'Suite', 'Lament', 'Air'],
    licenseStatus: 'verified_cc',
    copyrightOwner: 'World Commons Sound Library (CC0-1.0)',
    coverIndex: 2,
  },
  {
    language: 'Assamese',
    genre: 'Devotional',
    category: 'Devotional',
    count: 60,
    artists: ['Madhavdev Ensemble', 'Sankari Heritage Choir', 'Swami Ananda', 'Gaurav Sharma'],
    albums: ['Morning Borgeet', 'Namghar Lamp', 'Sacred Brahmaputra', 'Vedic Dawn'],
    titlePrefixes: ['Prabhat', 'Namghar', 'Shanti', 'Borgeet', 'Aarti', 'Omkar', 'Dhyan', 'Kirtan', 'Sankari', 'Ganga'],
    titleSuffixes: ['Vandana', 'Stotra', 'Dhun', 'Prarthana', 'Mantra', 'Chant', 'Bhajan', 'Aalap', 'Light', 'Peace'],
    licenseStatus: 'public_domain',
    copyrightOwner: 'Public Domain Sacred Archive',
    coverIndex: 3,
    lyricsTemplate:
      'Prabhat samaye dhyan kare man,\nShanti jharna bahe niranjan.\nDeep jwale mandir angan mein,\nNirmal sur baje har kan mein.',
  },
  {
    language: 'Instrumental',
    genre: 'Classical & Acoustic',
    category: 'Instrumental',
    count: 65,
    artists: ['Pt. Raghavendra Joshi', 'Nikhil Banerjee Tribute', 'Clara Thorne', 'Bansuri Collective'],
    albums: ['Raga Bhairavi Solo', 'Bansuri & Rain', 'Grand Piano Studies', 'Strings of Assam'],
    titlePrefixes: ['Bansuri', 'Sitar', 'Sarod', 'Piano', 'Violin', 'Tabla', 'Santoor', 'Cello', 'Acoustic', 'Harp'],
    titleSuffixes: ['Etude', 'Aalap', 'Jor', 'Nocturne', 'Reverie', 'Sonata', 'Cadence', 'Prelude', 'Fantasy', 'Vignette'],
    licenseStatus: 'public_domain',
    copyrightOwner: 'Classical Public Domain & CC0',
    coverIndex: 1,
  },
  {
    language: 'Instrumental',
    genre: 'Ambient & Lo-Fi',
    category: 'Relaxing',
    count: 65,
    artists: ['Moonlit Lo-Fi Lab', 'Hojai Chill Collective', 'Quiet Harbor', 'Deep Slate'],
    albums: ['3AM Study Tape', 'Rain on Tin Roof', 'Sleep Sanctuary', 'Lavender Haze'],
    titlePrefixes: ['Moonbeam', 'Soft', 'Driftwood', 'Midnight', 'Cloud', 'Still', 'Warm', 'Raindrop', 'Feather', 'Calm'],
    titleSuffixes: ['Study', 'Slumber', 'Mist', 'Tape', 'Glow', 'Breathing', 'Breeze', 'Horizon', 'Loop', 'Silence'],
    licenseStatus: 'original_licensed',
    copyrightOwner: 'BLUEMOON CK ENTERPRISES (Original)',
    coverIndex: 2,
  },
  {
    language: 'English',
    genre: 'Talk & Culture',
    category: 'Podcasts',
    count: 45,
    artists: ['BLUEMOON Editorial Desk', 'Northeast Creators Podcast', 'Soundcraft Weekly'],
    albums: ['Voices of Assam', 'Inside Independent Audio', 'Mindful Evening Talks'],
    titlePrefixes: ['Episode', 'Session', 'Dialogue', 'Story', 'Notes'],
    titleSuffixes: ['Folk Instruments of Assam', 'Building Free-First Audio', 'Raga & Mood Science', 'Hojai Heritage Walk', 'Acoustic Mastering Basics'],
    licenseStatus: 'original_licensed',
    copyrightOwner: 'BLUEMOON CK ENTERPRISES (Original)',
    coverIndex: 0,
  },
  {
    language: 'Multilingual',
    genre: 'Live Curated Mix',
    category: 'Radio',
    count: 30,
    artists: ['BLUEMOON Radio Desk'],
    albums: ['24/7 Continuous Streams'],
    titlePrefixes: ['BLUEMOON FM', 'Hojai Night', 'Assam Folk', 'Midnight Raga', 'World Chill'],
    titleSuffixes: ['Station 101', 'Live Stream', 'Continuous Mix', 'Late Night Feed', 'Morning Broadcast'],
    licenseStatus: 'original_licensed',
    copyrightOwner: 'BLUEMOON CK ENTERPRISES (Original)',
    coverIndex: 3,
  },
];

function generate720Catalog(): Song[] {
  const tracks: Song[] = [];
  let seq = 1;

  for (const bucket of BUCKETS) {
    for (let i = 0; i < bucket.count; i++) {
      const id = `BM_${String(seq).padStart(4, '0')}`;
      const prefix = bucket.titlePrefixes[i % bucket.titlePrefixes.length];
      const suffix = bucket.titleSuffixes[Math.floor(i / bucket.titlePrefixes.length) % bucket.titleSuffixes.length];
      const cycle = Math.floor(i / (bucket.titlePrefixes.length * bucket.titleSuffixes.length));
      const title =
        bucket.category === 'Podcasts'
          ? `${prefix} ${i + 1}: ${suffix}`
          : cycle > 0
            ? `${prefix} ${suffix} (${cycle + 1})`
            : `${prefix} ${suffix}`;

      const artist = bucket.artists[i % bucket.artists.length];
      const album = bucket.albums[i % bucket.albums.length];
      const durationSec =
        bucket.category === 'Podcasts'
          ? 620 + (i % 14) * 45
          : bucket.category === 'Radio'
            ? 3600
            : 155 + ((seq * 17) % 145);

      const month = String(1 + (seq % 12)).padStart(2, '0');
      const day = String(1 + (seq % 28)).padStart(2, '0');
      const year = seq > 620 || i < 4 ? '2026' : seq % 2 === 0 ? '2025' : '2024';

      const artworkUrl =
        i % 5 === 0
          ? GENERATED_COVERS[(bucket.coverIndex + i) % GENERATED_COVERS.length]
          : GENERATED_COVERS[bucket.coverIndex];

      tracks.push({
        id,
        title,
        artist,
        album,
        language: bucket.language,
        genre: bucket.genre,
        category: bucket.category,
        durationSec,
        releaseDate: `${year}-${month}-${day}`,
        artworkUrl,
        audioUrl: `bluemoon://synth/${id}`,
        lyrics: bucket.lyricsTemplate || '',
        copyrightOwner: bucket.copyrightOwner,
        licenseStatus: bucket.licenseStatus,
        isFeatured: i < 2 || seq <= 12,
        isTrending: i % 9 === 0 || seq % 19 === 0,
        isActive: true,
        playCount: 120 + ((seq * 73) % 4800),
        source: 'core',
      });

      seq++;
    }
  }

  return tracks;
}

export const CORE_CATALOG: Song[] = generate720Catalog();

export function deriveArtistsFromSongs(songs: Song[]): Artist[] {
  const map = new Map<string, Artist>();
  for (const song of songs) {
    if (!song.isActive) continue;
    if (!map.has(song.artist)) {
      const id = `art_${song.artist.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')}`;
      map.set(song.artist, {
        id,
        name: song.artist,
        primaryLanguage: song.language,
        bio: `${song.artist} is a featured ${song.language} ${song.genre} creator streaming authorized works on BLUEMOON MUSIC.`,
        verified: song.licenseStatus !== 'pending_review',
        artworkUrl: song.artworkUrl,
      });
    }
  }
  return Array.from(map.values());
}

export function deriveAlbumsFromSongs(songs: Song[]): Album[] {
  const map = new Map<string, Album>();
  for (const song of songs) {
    if (!song.isActive) continue;
    const key = `${song.album}::${song.artist}`;
    if (!map.has(key)) {
      const id = `alb_${key.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 80)}`;
      map.set(key, {
        id,
        title: song.album,
        artist: song.artist,
        language: song.language,
        genre: song.genre,
        releaseDate: song.releaseDate,
        artworkUrl: song.artworkUrl,
      });
    }
  }
  return Array.from(map.values());
}

export const DEFAULT_GENRES: TaxonomyItem[] = [
  { id: 'folk_bihu', name: 'Folk & Bihu', description: 'Traditional and modern folk rhythms from Assam and Northeast India.', isActive: true },
  { id: 'indie_classical', name: 'Indie & Classical', description: 'Acoustic singer-songwriter works and Hindustani ragas.', isActive: true },
  { id: 'electronic_indie', name: 'Electronic & Indie', description: 'Nocturnal synth landscapes and contemporary vocal cuts.', isActive: true },
  { id: 'devotional', name: 'Devotional', description: 'Borgeet, mantras, bhajans, and contemplative sacred sound.', isActive: true },
  { id: 'classical_acoustic', name: 'Classical & Acoustic', description: 'Pure instrumental performances on sitar, bansuri, piano, and guitar.', isActive: true },
  { id: 'ambient_lofi', name: 'Ambient & Lo-Fi', description: 'Relaxing study beats, sleep drones, and soft atmospheric beds.', isActive: true },
  { id: 'regional_heritage', name: 'Regional Heritage', description: 'Multi-lingual sounds from across India.', isActive: true },
  { id: 'world_acoustic', name: 'World Acoustic', description: 'Global traditional instruments and cross-cultural suites.', isActive: true },
];

export const DEFAULT_LANGUAGES: TaxonomyItem[] = [
  { id: 'assamese', name: 'Assamese', description: 'Songs from Assam including Bihu, Borgeet, and modern indie.', isActive: true },
  { id: 'hindi', name: 'Hindi', description: 'Hindi acoustic, classical, and contemporary indie music.', isActive: true },
  { id: 'english', name: 'English', description: 'International English indie, electronic, and acoustic tracks.', isActive: true },
  { id: 'bengali', name: 'Bengali', description: 'Bengali folk, Baul, and acoustic ballads.', isActive: true },
  { id: 'other_indian', name: 'Other Indian', description: 'Tamil, Punjabi, Marathi, Malayalam, Bodo, and Karbi.', isActive: true },
  { id: 'international', name: 'International', description: 'Japanese, Nordic, Celtic, West African, and Latin instrumental.', isActive: true },
  { id: 'instrumental', name: 'Instrumental', description: 'Pure non-vocal music for focus, relaxation, and study.', isActive: true },
];
