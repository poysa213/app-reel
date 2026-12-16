// node link.mjs <link> --reel my-first-reel [--from instagram] [--pt 123456]   prints the link to put in the bio, so each reel's visits can be told apart
import { arg, fail } from './lib.mjs';
import { linkKind } from './read-app.mjs';

export function trackedLink(link, reel, source = 'instagram', providerToken = null) {
  const k = linkKind(link), u = new URL(k.url), id = reel.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  if (k.kind === 'appstore') { if (providerToken) u.searchParams.set('pt', providerToken); u.searchParams.set('ct', id); u.searchParams.set('mt', '8'); }
  else if (k.kind === 'play') u.searchParams.set('referrer', `utm_source=${source}&utm_medium=bio&utm_campaign=${id}`);
  else { u.searchParams.set('utm_source', source); u.searchParams.set('utm_medium', 'bio'); u.searchParams.set('utm_campaign', id); }
  return u.href;
}
if (process.argv[1]?.endsWith('link.mjs')) {
  const link = process.argv[2], reel = arg('reel');
  if (!link || !reel || reel === true) fail('Usage: node link.mjs <link> --reel my-first-reel');
  console.log(trackedLink(link, reel, arg('from', 'instagram'), arg('pt', null)));
  const { kind } = linkKind(link);
  if (kind === 'appstore' && !arg('pt')) console.log('\nApp Store Connect counts a campaign only with your provider token: App Analytics > Acquisition > Campaigns shows it. Pass it with --pt.');
}
