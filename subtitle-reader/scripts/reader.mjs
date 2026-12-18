#!/usr/bin/env node
// Subtitle reader: find subtitles, serve them as a page synced to playback, queue the viewers' questions.
//   find    --lang de --query "achtsam morden" [--season 1 --episode 1] [--imdb tt123]
//   fetch   (same as find) --dir DIR [--pick N]       save the best (or N-th) candidate as UTF-8; refuses if the title is ambiguous
//   serve   --dir DIR [--port 8765] [--host 127.0.0.1]
//   pending --dir DIR                                 unanswered questions, one JSON per line
//   wait    --dir DIR [--timeout 240]                 block (seconds) until there are unanswered questions, print them
// DIR defaults to ~/subtitle-reader. Questions go to DIR/queue.jsonl, answers are DIR/answers/<id>.md.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const UA = { 'User-Agent': 'TemporaryUserAgent' }; // the legacy OpenSubtitles REST API wants this exact UA
const LANGS = { de: 'ger', en: 'eng', fr: 'fre', es: 'spa', it: 'ita', ru: 'rus', uk: 'ukr', pl: 'pol', pt: 'por',
  nl: 'dut', tr: 'tur', sv: 'swe', da: 'dan', no: 'nor', fi: 'fin', cs: 'cze', hu: 'hun', ro: 'rum', el: 'ell',
  he: 'heb', ar: 'ara', ja: 'jpn', ko: 'kor', zh: 'chi' };

export const langCode = l => {
  const c = String(l || '').toLowerCase();
  if (LANGS[c]) return LANGS[c];
  if (/^[a-z]{3}$/.test(c)) return c;
  throw new Error(`unknown language "${l}": use a 2-letter code (${Object.keys(LANGS).join(', ')}) or an ISO 639-2 code`);
};

// The REST API wants its path segments in alphabetical order.
export function searchUrl({ lang, query, season, episode, imdb }) {
  const seg = { sublanguageid: langCode(lang) };
  if (query) seg.query = encodeURIComponent(query.toLowerCase());
  if (imdb) seg.imdbid = String(imdb).replace(/^tt0*/i, '');
  if (season) seg.season = +season;
  if (episode) seg.episode = +episode;
  if (!seg.query && !seg.imdbid) throw new Error('need --query or --imdb');
  return 'https://rest.opensubtitles.org/search/' + Object.keys(seg).sort().map(k => `${k}-${seg[k]}`).join('/');
}

export function rank(list, { season, episode }) {
  const fits = s => (!season || +s.SeriesSeason === +season) && (!episode || +s.SeriesEpisode === +episode);
  return list.filter(s => ['srt', 'vtt'].includes(s.SubFormat))
    .sort((a, b) => fits(b) - fits(a) || b.SubDownloadsCnt - a.SubDownloadsCnt);
}

// A text query is fuzzy: "dark" also returns True Detective "The Long Bright Dark". Keep only the
// film/series whose title is the query — by its listed title or a release name like "Title.S01E01" / "Title 2004".
const norm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, ' ').trim();
const titleOf = s => (String(s.MovieName).match(/^"(.+?)"/) || [, s.MovieName])[1];
export const workOf = s => s.MovieKind === 'episode' ? s.SeriesIMDBParent : s.IDMovieImdb;
export function sameTitle(s, query) {
  const q = norm(query), t = norm(titleOf(s));
  if (t === q || `${t} ${s.MovieYear}` === q) return true;
  const release = new RegExp(`^${q} (s\\d|\\d{4}\\b|\\d+x\\d|se\\d)`);
  return [s.MovieReleaseName, s.SubFileName].some(r => release.test(norm(r)));
}
// → { list, sure }: sure = exactly one film/series matched the title (or the search was by IMDb id).
export function choose(list, a) {
  const ranked = rank(list, a);
  if (a.imdb) return { list: ranked, sure: true };
  const works = new Set(ranked.filter(s => sameTitle(s, a.query)).map(workOf));
  return works.size ? { list: ranked.filter(s => works.has(workOf(s))), sure: works.size === 1 } : { list: ranked, sure: false };
}

const pad = n => String(n).padStart(2, '0');
export const fileName = ({ query, imdb, season, episode, lang }, s) => {
  const slug = (query || titleOf(s) || `imdb${imdb}`).trim().toLowerCase().normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const se = (season || +s.SeriesSeason) && (episode || +s.SeriesEpisode)
    ? `.S${pad(season || s.SeriesSeason)}E${pad(episode || s.SeriesEpisode)}` : '';
  return `${slug}${se}.${lang}.${s.SubFormat}`;
};

async function search(a) {
  const res = await fetch(searchUrl(a), { headers: UA });
  if (!res.ok) throw new Error(`OpenSubtitles answered ${res.status}`);
  return choose(await res.json(), a);
}
const describe = (s, i) => `${i + 1}. ${s.SubFileName} | ${titleOf(s)} (${s.MovieYear})` +
  `${s.MovieKind === 'episode' ? ` S${pad(s.SeriesSeason)}E${pad(s.SeriesEpisode)}` : ''} | imdb tt${workOf(s)} | ${s.SubDownloadsCnt} downloads`;

// Subtitles --------------------------------------------------------------------------------------

export function decode(buf) {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); }
  catch { return new TextDecoder('windows-1252').decode(buf); } // old Western-European files
}
const toSec = s => s.trim().split(/\s+/)[0].replace(',', '.').split(':').reduce((a, x) => a * 60 + Number(x), 0);
// Uploaders and OpenSubtitles insert ads as cues ("Eine App: tryray.app", "www.osdb.link"); dialogue almost never has a domain.
const AD = /https?:\/\/|www\.|\b[\w-]+\.(com|org|net|app|link|tv|io)\b|opensubtitles/i;
// SRT and WebVTT: blocks separated by blank lines, a "start --> end" line, then the text.
export const parseSubs = text => text.replace(/^\uFEFF/, '').replace(/\r/g, '').trim().split(/\n\s*\n/).map(block => {
  const lines = block.split('\n');
  const i = lines.findIndex(l => l.includes('-->'));
  if (i < 0) return null;
  const [start, end] = lines[i].split('-->').map(toSec);
  const t = lines.slice(i + 1).join('\n').replace(/<[^>]+>/g, '').replace(/\{\\[^}]*\}/g, '').trim();
  return t && !AD.test(t) ? { start, end, text: t } : null;
}).filter(Boolean);

// Queue ------------------------------------------------------------------------------------------

const paths = dir => ({ dir, queue: path.join(dir, 'queue.jsonl'), answers: path.join(dir, 'answers') });
export const episodes = dir => fs.readdirSync(dir).filter(f => /\.(srt|vtt)$/i.test(f)).sort();
const readQueue = p => fs.existsSync(p.queue)
  ? fs.readFileSync(p.queue, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) : [];
const answerOf = (p, id) => { const f = path.join(p.answers, `${id}.md`); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null; };
export const pending = dir => { const p = paths(dir); return readQueue(p).filter(q => answerOf(p, q.id) === null); };

export function startServer({ dir, port = 8765, host = '127.0.0.1' }) {
  const p = paths(dir);
  fs.mkdirSync(p.answers, { recursive: true });
  const send = (res, code, body, type = 'application/json') => {
    res.writeHead(code, { 'content-type': `${type}; charset=utf-8`, 'cache-control': 'no-store' });
    res.end(typeof body === 'string' ? body : JSON.stringify(body));
  };
  const server = http.createServer(async (req, res) => {
    try {
      const u = new URL(req.url, 'http://x');
      const ep = u.searchParams.get('ep');
      if (ep !== null && !episodes(dir).includes(ep)) return send(res, 404, { error: 'no such file' });
      if (u.pathname === '/') return send(res, 200, fs.readFileSync(path.join(HERE, 'index.html'), 'utf8'), 'text/html');
      if (u.pathname === '/api/episodes') return send(res, 200, episodes(dir));
      if (u.pathname === '/api/subs' && ep) return send(res, 200, parseSubs(decode(fs.readFileSync(path.join(dir, ep)))));
      if (u.pathname === '/api/state' && ep) return send(res, 200,
        readQueue(p).filter(q => q.ep === ep).map(q => ({ ...q, answer: answerOf(p, q.id) })));
      if (u.pathname === '/api/ask' && req.method === 'POST') {
        let body = '';
        for await (const ch of req) { body += ch; if (body.length > 1e5) return send(res, 413, { error: 'too big' }); }
        const q = JSON.parse(body);
        if (!episodes(dir).includes(q.ep) || !String(q.text || '').trim()) return send(res, 400, { error: 'need ep and text' });
        const item = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), ep: q.ep, cue: Number(q.cue),
          time: String(q.time || '').slice(0, 10), text: String(q.text).trim().slice(0, 1000), line: String(q.line || '').slice(0, 1000) };
        fs.appendFileSync(p.queue, JSON.stringify(item) + '\n');
        return send(res, 200, item);
      }
      send(res, 404, { error: 'not found' });
    } catch (e) { send(res, 500, { error: e.message }); }
  });
  return new Promise((resolve, reject) => {
    let tries = 0;
    server.on('error', e => {
      if (e.code === 'EADDRINUSE' && port && tries++ < 10) server.listen(++port, host); else reject(e);
    });
    server.listen(port, host, () => resolve(server));
  });
}

// CLI --------------------------------------------------------------------------------------------

async function main() {
  const { positionals: [cmd], values: a } = parseArgs({ allowPositionals: true, options: {
    lang: { type: 'string' }, query: { type: 'string' }, imdb: { type: 'string' },
    season: { type: 'string' }, episode: { type: 'string' }, pick: { type: 'string' },
    dir: { type: 'string', default: path.join(os.homedir(), 'subtitle-reader') },
    port: { type: 'string', default: '8765' }, host: { type: 'string', default: '127.0.0.1' },
    timeout: { type: 'string', default: '240' } } });
  const dir = path.resolve(a.dir.replace(/^~(?=\/|$)/, os.homedir()));

  if (cmd === 'find' || cmd === 'fetch') {
    const { list, sure } = await search(a);
    if (!list.length) { console.error('nothing found: try the original title, --imdb, or no --season/--episode'); process.exit(1); }
    const unsure = `no single film/series is titled "${a.query}" here — check the titles, then rerun with --imdb ttID (or --pick N)`;
    if (cmd === 'find') {
      if (!sure) console.log(`! ${unsure}`);
      list.slice(0, 10).forEach((s, i) => console.log(describe(s, i)));
      return;
    }
    if (!sure && !a.pick) { console.error(unsure); list.slice(0, 10).forEach((s, i) => console.error(describe(s, i))); process.exit(1); }
    const s = list[+(a.pick || 1) - 1];
    if (!s) { console.error(`only ${list.length} candidates`); process.exit(1); }
    const raw = zlib.gunzipSync(Buffer.from(await (await fetch(s.SubDownloadLink, { headers: UA })).arrayBuffer()));
    let text;
    try { text = new TextDecoder(s.SubEncoding || 'utf-8').decode(raw); } catch { text = decode(raw); }
    fs.mkdirSync(dir, { recursive: true });
    const out = path.join(dir, fileName({ ...a, lang: langCode(a.lang) }, s));
    fs.writeFileSync(out, text);
    console.log(`${out}  ← ${s.SubFileName}, ${parseSubs(text).length} lines`);
  } else if (cmd === 'serve') {
    fs.mkdirSync(dir, { recursive: true });
    const server = await startServer({ dir, port: +a.port, host: a.host });
    const { port } = server.address();
    console.log(`http://${a.host === '0.0.0.0' ? os.hostname() : 'localhost'}:${port}  (dir ${dir})`);
  } else if (cmd === 'pending') {
    pending(dir).forEach(q => console.log(JSON.stringify(q)));
  } else if (cmd === 'wait') {
    const until = Date.now() + +a.timeout * 1000;
    for (;;) {
      const q = fs.existsSync(dir) ? pending(dir) : [];
      if (q.length) { q.forEach(x => console.log(JSON.stringify(x))); return; }
      if (Date.now() > until) { console.log('no questions yet; run wait again'); return; }
      await new Promise(r => setTimeout(r, 1000));
    }
  } else {
    console.error('usage: reader.mjs find|fetch|serve|pending|wait [options] — see the header of this file');
    process.exit(2);
  }
}

// realpath: the skill is usually run through a symlink (~/.claude/skills/…)
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch(e => { console.error(e.message); process.exit(1); });
