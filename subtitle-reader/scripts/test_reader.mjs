// node --test subtitle-reader/scripts/test_reader.mjs — offline: parsing, search URL, server API, pending/wait.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { langCode, searchUrl, rank, choose, sameTitle, fileName, decode, parseSubs, pending, startServer } from './reader.mjs';

const READER = path.join(path.dirname(fileURLToPath(import.meta.url)), 'reader.mjs');
// run the CLI through a symlink, as an installed skill is
const LINKED = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'reader-link-')), 'reader.mjs');
fs.symlinkSync(READER, LINKED);
const SRT = '\uFEFF1\r\n00:00:29,160 --> 00:00:31,720\r\n[Häcksler springt lautstark an]\r\n\r\n2\r\n00:01:01,000 --> 00:01:03,500\r\n<i>Zeile eins</i>\r\nZeile zwei\r\n\r\n';

test('language codes', () => {
  assert.equal(langCode('de'), 'ger');
  assert.equal(langCode('GER'), 'ger');
  assert.throws(() => langCode('german'));
});

test('search URL has alphabetical segments', () => {
  assert.equal(searchUrl({ lang: 'de', query: 'Achtsam Morden', season: '1', episode: '2' }),
    'https://rest.opensubtitles.org/search/episode-2/query-achtsam%20morden/season-1/sublanguageid-ger');
  assert.equal(searchUrl({ lang: 'en', imdb: 'tt0068646' }), 'https://rest.opensubtitles.org/search/imdbid-68646/sublanguageid-eng');
  assert.throws(() => searchUrl({ lang: 'de' }));
});

test('rank: matching episode first, then downloads; non-text formats dropped', () => {
  const r = rank([
    { SubFormat: 'srt', SeriesSeason: '1', SeriesEpisode: '3', SubDownloadsCnt: '900' },
    { SubFormat: 'sub', SeriesSeason: '1', SeriesEpisode: '2', SubDownloadsCnt: '999' },
    { SubFormat: 'srt', SeriesSeason: '1', SeriesEpisode: '2', SubDownloadsCnt: '10' },
    { SubFormat: 'srt', SeriesSeason: '1', SeriesEpisode: '2', SubDownloadsCnt: '50' },
  ], { season: '1', episode: '2' });
  assert.deepEqual(r.map(s => s.SubDownloadsCnt), ['50', '10', '900']);
});

test('choose: only the film/series that carries the title', () => {
  const ep = (name, file, parent, n) => ({ MovieKind: 'episode', MovieName: name, MovieYear: '2017', SubFileName: file,
    MovieReleaseName: file, SeriesIMDBParent: parent, SeriesSeason: '1', SeriesEpisode: '1', SubFormat: 'srt', SubDownloadsCnt: n });
  const dark = [
    ep('"True Detective" The Long Bright Dark', 'True.Detective.S01E01.srt', '2356777', '145410'),
    ep('"Dark Matter" Are You Happy', 'Dark.Matter.2024.S01E01.srt', '19231492', '1937'),
  ];
  assert.equal(choose(dark, { query: 'dark', season: '1', episode: '1' }).sure, false, 'no series is titled "Dark"');
  assert.equal(choose(dark, { imdb: 'tt5753856' }).sure, true);
  const right = [...dark, ep('"Dark" Geheimnisse', 'dark-1-x-1-WEBRip.srt', '5753856', '50')];
  const c = choose(right, { query: 'Dark', season: '1', episode: '1' });
  assert.deepEqual([c.sure, c.list.map(s => s.SeriesIMDBParent)], [true, ['5753856']]);

  const mv = (name, file, n) => ({ MovieKind: 'movie', MovieName: name, MovieYear: '2004', SubFileName: file, MovieReleaseName: '',
    IDMovieImdb: '363163', SubFormat: 'srt', SubDownloadsCnt: n });
  const downfall = [mv('Downfall', 'Downfall (2004) m-HD.German.srt', '9239'), mv('Downfall', 'Der Untergang [2004 1080p].srt', '7527')];
  assert.deepEqual(choose(downfall, { query: 'der untergang' }).list.length, 2, 'German release name finds the English-titled film');
  assert.equal(sameTitle(ep('"Achtsam Morden" Atmen', 'Achtsam.Morden.S01E01.WEBRip.srt', '1', '1'), 'achtsam morden'), true);
});

test('file names', () => {
  const s = { SubFormat: 'srt', SeriesSeason: '1', SeriesEpisode: '2', MovieReleaseName: 'x' };
  assert.equal(fileName({ query: 'Achtsam Mörden', season: '1', episode: '2', lang: 'ger' }, s), 'achtsam-morden.S01E02.ger.srt');
  assert.equal(fileName({ imdb: 'tt5753856', season: '1', episode: '1', lang: 'ger' }, { ...s, MovieName: '"Dark" Geheimnisse' }), 'dark.S01E01.ger.srt');
  assert.equal(fileName({ query: 'Der Untergang', lang: 'ger' }, { SubFormat: 'srt', SeriesSeason: '0', SeriesEpisode: '0' }), 'der-untergang.ger.srt');
});

test('SRT: BOM, CRLF, tags, multi-line', () => {
  assert.deepEqual(parseSubs(SRT), [
    { start: 29.16, end: 31.72, text: '[Häcksler springt lautstark an]' },
    { start: 61, end: 63.5, text: 'Zeile eins\nZeile zwei' },
  ]);
});

test('WebVTT with short timestamps and cue settings', () => {
  const vtt = 'WEBVTT\n\n00:05.000 --> 00:07.250 align:start\nHallo\n\n1:00:00.000 --> 1:00:01.000\nTschüss\n';
  assert.deepEqual(parseSubs(vtt), [{ start: 5, end: 7.25, text: 'Hallo' }, { start: 3600, end: 3601, text: 'Tschüss' }]);
});

test('ad cues are dropped', () => {
  const srt = '1\n00:00:06,000 --> 00:00:09,000\nPlay drücken. Untertitel erscheinen.\nÜber 200 Sprachen. Eine App:  tryray.app\n\n' +
    '2\n00:00:24,000 --> 00:00:27,000\nWir vertrauen darauf, dass die Zeit linear verläuft.\n\n3\n00:40:00,000 --> 00:40:02,000\n-=[ ai.OpenSubtitles.com ]=-\n\n' +
    '4\n00:41:00,000 --> 00:41:02,000\nwww.osdb.link/lm\n';
  assert.deepEqual(parseSubs(srt).map(c => c.start), [24]);
});

test('decode falls back to windows-1252', () => {
  assert.equal(decode(Buffer.from('Grüße', 'utf8')), 'Grüße');
  assert.equal(decode(Buffer.from([0x47, 0x72, 0xfc, 0xdf, 0x65])), 'Grüße');
});

test('server: episodes, subs, ask, answer, pending, path traversal', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'reader-'));
  fs.writeFileSync(path.join(dir, 'show.S01E01.ger.srt'), SRT);
  fs.writeFileSync(path.join(dir, 'secret.txt'), 'no');
  const server = await startServer({ dir, port: 0 });
  const url = `http://127.0.0.1:${server.address().port}`;
  const get = async p => { const r = await fetch(url + p); return [r.status, await r.json()]; };
  try {
    assert.deepEqual(await get('/api/episodes'), [200, ['show.S01E01.ger.srt']]);
    assert.equal((await get('/api/subs?ep=show.S01E01.ger.srt'))[1].length, 2);
    assert.equal((await get('/api/subs?ep=secret.txt'))[0], 404);
    assert.equal((await get('/api/subs?ep=../../etc/passwd'))[0], 404);
    assert.equal((await fetch(url + '/')).status, 200);

    const post = b => fetch(url + '/api/ask', { method: 'POST', body: JSON.stringify(b) });
    assert.equal((await post({ ep: 'nope.srt', text: 'x' })).status, 400);
    assert.equal((await post({ ep: 'show.S01E01.ger.srt', text: '  ' })).status, 400);
    const item = await (await post({ ep: 'show.S01E01.ger.srt', cue: 0, time: '00:29', text: 'Häcksler', line: '[Häcksler springt lautstark an]' })).json();
    assert.match(item.id, /^[a-z0-9]+$/);
    assert.deepEqual(pending(dir).map(q => q.text), ['Häcksler']);

    fs.writeFileSync(path.join(dir, 'answers', `${item.id}.md`), '**der Häcksler** — измельчитель');
    const [, state] = await get('/api/state?ep=show.S01E01.ger.srt');
    assert.equal(state[0].answer, '**der Häcksler** — измельчитель');
    assert.deepEqual(pending(dir), []);
  } finally { server.close(); fs.rmSync(dir, { recursive: true }); }
});

test('wait blocks until a question arrives, then prints it', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'reader-'));
  try {
    const child = spawn(process.execPath, [LINKED, 'wait', '--dir', dir, '--timeout', '20']);
    let out = '';
    child.stdout.on('data', d => { out += d; });
    await new Promise(r => setTimeout(r, 1500));
    assert.equal(out, '', 'nothing printed before a question');
    fs.appendFileSync(path.join(dir, 'queue.jsonl'), JSON.stringify({ id: 'abc', ep: 'e.srt', text: 'Wort' }) + '\n');
    const code = await new Promise(r => child.on('exit', r));
    assert.equal(code, 0);
    assert.equal(JSON.parse(out).text, 'Wort');
  } finally { fs.rmSync(dir, { recursive: true }); }
});
