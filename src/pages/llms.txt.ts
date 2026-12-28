import { words as common } from '../lib/common';
import { fill } from '../lib/texts-fill';
import { texts } from '../lib/texts';
import release from '../data/release.json';

const site = 'https://oriterm.com';
const places = [
  ['features', '/features/'],
  ['help', '/docs/'],
  ['films', '/videos/'],
  ['screenshots', '/screenshots/'],
  ['benchmarks', '/benchmarks/'],
  ['roadmap', '/roadmap/'],
  ['changes', '/changelog/'],
  ['install', '/install/'],
];

export function GET() {
  const words = texts('llms');
  return new Response(
    [
      '# Oriterm',
      '',
      common['experimental.text'],
      '',
      `> ${fill(words['about.text'], release)} ${words[release.files.length ? 'ready.text' : 'none.text']}`,
      '',
      words['earlier.text'],
      '',
      `## ${words['pages.label']}`,
      '',
      ...places.map(([key, to]) => `- [${common[`${key}.label` as keyof typeof common]}](${site}${to})`),
      `- [${texts('schemes')['page.heading']}](${site}/color-schemes/)`,
      '',
    ].join('\n')
  );
}
