// node read-app.mjs <website, App Store or Google Play link> --out reels/my-app [--country us]
// Writes <out>/app/app.json (what the product says about itself, and what its users say), screen.png (a phone screenshot) and icon.png.
import fs from 'node:fs';
import path from 'node:path';
import { arg, fail } from './lib.mjs';

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '—', ndash: '–', rsquo: '’', lsquo: '‘', hellip: '…', copy: '©' };
export const clean = (s = '') => s.replace(/<(script|style|noscript|svg|template)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&#x([\da-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&(\w+);/g, (m, n) => entities[n.toLowerCase()] ?? m).replace(/\s+/g, ' ').trim();
const attr = (tag, name) => { const m = tag.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i')); return m ? clean(m[2] ?? m[3] ?? m[4]) : null; };

export function linkKind(input) {
  const url = new URL(/^https?:\/\//i.test(input) ? input : 'https://' + input);
  if (/(^|\.)apps\.apple\.com$/.test(url.hostname)) { const id = url.pathname.match(/id(\d+)/)?.[1]; if (id) return { kind: 'appstore', id, country: url.pathname.match(/^\/([a-z]{2})\//)?.[1] || null, url: url.href }; }
  if (url.hostname === 'play.google.com' && url.searchParams.get('id')) return { kind: 'play', id: url.searchParams.get('id'), url: url.href };
  return { kind: 'website', url: url.href };
}
/** The facts on a page: no guessing, only what it says. */
export function readPage(html, base) {
  const meta = {};
  for (const tag of html.match(/<meta\b[^>]*>/gi) || []) { const k = attr(tag, 'property') || attr(tag, 'name'); if (k) meta[k.toLowerCase()] ??= attr(tag, 'content'); }
  const heads = (n, max) => [...html.matchAll(new RegExp(`<h${n}\\b[^>]*>([\\s\\S]*?)</h${n}>`, 'gi'))].map((m) => clean(m[1])).filter(Boolean).slice(0, max);
  const links = [...html.matchAll(/<a\b[^>]*href=["']([^"']+)["']/gi)].map((m) => { try { return new URL(m[1].replace(/&amp;/g, '&'), base).href; } catch { return null; } }).filter(Boolean);
  const icons = [...html.matchAll(/<link\b[^>]*rel=["'][^"']*icon[^"']*["'][^>]*>/gi)].map((m) => ({ href: attr(m[0], 'href'), big: /apple-touch/i.test(m[0]) })).filter((i) => i.href).sort((a, b) => b.big - a.big);
  const text = clean(html.match(/<body[\s\S]*<\/body>/i)?.[0] || html);
  return {
    title: clean(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]), description: meta['description'] || meta['og:description'] || null, siteName: meta['og:site_name'] || null, color: meta['theme-color'] || null, image: meta['og:image'] || null,
    h1: heads(1, 3), h2: heads(2, 14), h3: heads(3, 24), prices: [...new Set(text.match(/(?:[$€£]\s?\d[\d.,]*|\d[\d.,]*\s?(?:€|USD|EUR))(?:\s?\/\s?\w+)?/g) || [])].slice(0, 12), text: text.slice(0, 9000),
    icon: icons[0] ? new URL(icons[0].href, base).href : null, appStore: links.find((l) => /apps\.apple\.com\/.*id\d+/.test(l)) || null, play: links.find((l) => /play\.google\.com\/store\/apps\/details/.test(l)) || null,
    pages: [...new Set(links.filter((l) => new URL(l).host === new URL(base).host && /pricing|feature|how-it-works|about|faq|reviews|customers/i.test(l)).map((l) => l.split('#')[0]))].slice(0, 6),
  };
}
const get = async (url, as = 'text') => { const r = await fetch(url, { headers: { 'user-agent': UA, 'accept-language': 'en' }, redirect: 'follow', signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(`${url} answered ${r.status}`); return as === 'buffer' ? Buffer.from(await r.arrayBuffer()) : r[as](); };

async function appStore(id, country = 'us') {
  const a = (await get(`https://itunes.apple.com/lookup?id=${id}&country=${country}`, 'json')).results?.[0];
  if (!a) throw new Error(`The App Store has no app ${id} in "${country}". Try --country with the two-letter code of a country where it is sold.`);
  const feed = await get(`https://itunes.apple.com/${country}/rss/customerreviews/id=${id}/sortBy=mostRecent/json`, 'json').catch(() => null);
  const reviews = [feed?.feed?.entry].flat().filter((e) => e?.['im:rating']).map((e) => ({ stars: +e['im:rating'].label, title: e.title.label, text: e.content.label.slice(0, 400) })).slice(0, 30);
  return { name: a.trackName, maker: a.sellerName, category: a.primaryGenreName, price: a.formattedPrice, rating: a.averageUserRating, ratings: a.userRatingCount, description: a.description?.slice(0, 5000), icon: a.artworkUrl512, screenshots: (a.screenshotUrls || []).map((u) => u.replace(/\/\d+x\d+bb\./, '/1290x2796bb.')), site: a.sellerUrl || null, url: a.trackViewUrl, reviews };
}

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  const input = process.argv[2], out = arg('out');
  if (!input || !out || out === true) fail('Usage: node read-app.mjs <website or store link> --out reels/my-app');
  const link = linkKind(input), dir = path.resolve(out, 'app'), problems = [];
  fs.mkdirSync(dir, { recursive: true });
  const app = { link: link.url, kind: link.kind, readAt: new Date().toISOString() };
  const tryTo = async (what, f) => { try { return await f(); } catch (e) { problems.push(`${what}: ${e.message}`); return null; } };
  const readStore = (id, c) => tryTo('App Store', () => appStore(id, arg('country', c || 'us')));

  // stores often link to a press, help or privacy page: the front page says more
  const home = (u) => (u && /\/(press|support|help|contact|privacy|legal|terms|faq)\b/i.test(new URL(u).pathname) ? new URL('/', u).href : u);
  let siteUrl = link.kind === 'website' ? link.url : null;
  if (link.kind === 'appstore') { app.appStore = await readStore(link.id, link.country); siteUrl = home(app.appStore?.site); }
  if (link.kind === 'play') app.play = await tryTo('Google Play', async () => { const { title, description, text, image } = readPage(await get(link.url + (link.url.includes('hl=') ? '' : '&hl=en')), link.url); return { name: title.replace(/ - Apps on Google Play$/, ''), description, text, icon: image }; });
  if (siteUrl) app.site = await tryTo('Website', async () => { const html = await get(siteUrl), page = { url: siteUrl, ...readPage(html, siteUrl) }; page.more = (await Promise.all(page.pages.slice(0, 4).map((u) => tryTo(u, async () => { const p = readPage(await get(u), u); return { url: u, title: p.title, h1: p.h1, h2: p.h2, prices: p.prices, text: p.text.slice(0, 3500) }; })))).filter(Boolean); return page; });
  if (app.site?.appStore && !app.appStore) { const k = linkKind(app.site.appStore); app.appStore = await readStore(k.id, k.country); }
  if (!app.site && !app.appStore && !app.play) fail(`Could not read ${link.url}\n${problems.join('\n')}`);

  // a real picture of the product beats an invented one
  const save = (name, url) => tryTo(name, async () => { fs.writeFileSync(path.join(dir, name), await get(url, 'buffer')); return name; });
  app.files = { icon: null, screen: null, storeScreens: [] };
  const icon = app.appStore?.icon || app.play?.icon || app.site?.icon;
  if (icon) app.files.icon = await save('icon' + (/\.(svg|ico|jpe?g|webp)(\?|$)/i.exec(icon)?.[0].replace('?', '') || '.png'), icon);
  for (const [i, u] of (app.appStore?.screenshots || []).slice(0, 5).entries()) { const f = await save(`store-${i + 1}.jpg`, u); if (!f) continue; const png = fs.readFileSync(path.join(dir, f)).subarray(1, 4).toString() === 'PNG', name = png ? f.replace('.jpg', '.png') : f; if (png) fs.renameSync(path.join(dir, f), path.join(dir, name)); app.files.storeScreens.push(name); }
  if (siteUrl) app.files.screen = await tryTo('Screenshot', async () => {
    const { chromium } = await import('playwright'), b = await chromium.launch();
    try { const p = await b.newPage({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }); await p.goto(siteUrl, { waitUntil: 'load', timeout: 45000 }); await p.waitForTimeout(2500); await p.screenshot({ path: path.join(dir, 'screen.png') }); return 'screen.png'; } finally { await b.close(); }
  });
  app.problems = problems;
  fs.writeFileSync(path.join(dir, 'app.json'), JSON.stringify(app, null, 2));
  console.log(`Read ${app.appStore?.name || app.site?.siteName || app.site?.title || app.play?.name}`);
  console.log(`  ${path.relative('.', path.join(dir, 'app.json'))}  ${app.appStore ? `${app.appStore.reviews.length} reviews, ` : ''}${app.site ? `${1 + app.site.more.length} pages` : 'no website'}`);
  console.log(`  pictures: ${[app.files.icon, app.files.screen, ...app.files.storeScreens].filter(Boolean).join(', ') || 'none'}`);
  for (const p of problems) console.log('  ! ' + p);
}
