import changes from '../data/changes.json';
import { texts } from '../lib/texts';

const safe = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const plain = (text: string) => safe(text.replace(/`/g, ''));
// The description is a piece of a page, so names are code in it as they are there.
const marked = (text: string) => safe(text).replace(/`([^`]+)`/g, '<code>$1</code>');

export function GET() {
  const words = texts('changes');
  const items = changes.map(
    (one) =>
      `<item><title>Oriterm ${one.version}</title><link>https://oriterm.com/changelog/#${one.version}</link>` +
      `<guid isPermaLink="false">ori-term-${one.version}</guid><pubDate>${new Date(`${one.date}T12:00:00Z`).toUTCString()}</pubDate>` +
      `<description>${safe(`<p>${marked(one.summary)}</p><ul>${one.points.map((point) => `<li>${marked(point)}</li>`).join('')}</ul>`)}</description></item>`
  );
  return new Response(
    `<?xml version="1.0" encoding="utf-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>` +
      `<title>${plain(words['page.heading'])} - Oriterm</title><link>https://oriterm.com/changelog/</link><description>${plain(words['feed.text'])}</description>` +
      `<atom:link href="https://oriterm.com/changes.xml" rel="self" type="application/rss+xml"/>${items.join('')}</channel></rss>\n`
  );
}
