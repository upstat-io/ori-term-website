import reference from '../../data/reference.json';
import { base } from '../../lib/base';
import { docSections, guides, LISTS } from '../../lib/docs-nav';
import { plain } from '../../lib/rich';
import { samples, texts } from '../../lib/texts';
import { unsigned } from '../../lib/unsigned';

interface Row {
  id: string;
  group?: string;
  heading?: string;
  title?: string;
  names?: { name: string }[];
  help?: string;
  words?: string;
  options?: { name: string; help: string }[];
  arguments?: { name: string; help: string }[];
  payload?: { name: string; help: string }[];
}

const titles = Object.fromEntries(docSections.flatMap((one) => one.pages).map((one) => [one.page, one.title]));

/** The parts of the guides, each with its text and its samples. */
const written = guides.flatMap(([page, name]) => {
  const words = texts(`help_${name}`);
  const code = samples(`help_${name}`);
  const href = `${base}/docs/${page}/`;
  const lead = plain(words['page.lead']);
  // Below its own name a page has what it is about.
  const out: { title: string; page: string; href: string; texts: string[]; all?: string }[] = [{ title: titles[page], page: lead, href, texts: [titles[page], '', lead] }];
  for (const [key, text] of Object.entries(words)) {
    const [part, kind] = key.split('.');
    if (part === 'page') continue;
    if (kind === 'heading') {
      out.push({ title: text, page: titles[page], href: `${href}#${part}`, texts: [text, titles[page], ''] });
    } else if (kind === 'seek') {
      out.at(-1)!.texts[1] += ` ${text}`;
    } else {
      const own = kind === 'text' ? Object.keys(code).filter((one) => one.split('_')[0] === part).map((one) => code[one]) : [];
      const last = out.at(-1)!.texts;
      last[2] = [last[2], plain(text), ...own].join(' ');
    }
  }
  out[0].all = out.flatMap((one) => one.texts).join(' ');
  return out;
});

/** How one gets past what a system asks of an app that is not signed. It stands on the page with the downloads, and those
 *  who meet it look for it in the docs. */
const install = texts('install');
const opening = [['windows', 'win_first'], ['macos', 'mac_first']].filter(([system]) => unsigned(system)).map(([system, name]) => ({
  title: install[`${name}.heading`],
  page: install['page.heading'],
  href: `${base}/install/#${system}`,
  texts: [install[`${name}.heading`], install[`${name}.seek`], plain(install[`${name}.text`])],
}));

/** The name of a setting, with that of its group, without which many say too little: Size, Main, Level. */
function named(row: Row, rows: Row[]) {
  const group = rows.find((one) => one.group === row.group)?.heading ?? row.group;
  return group && !row.title!.toLowerCase().includes(group.toLowerCase()) ? `${group}: ${row.title}` : row.title!;
}

/** Each setting, action and event. */
const listed = LISTS.flatMap((list) =>
  (reference[list] as Row[]).map((row) => ({
    title: row.title ? (list === 'settings' ? named(row, reference[list] as Row[]) : row.title) : row.id,
    page: `${row.title ? `${row.id} - ` : ''}${titles[`all-${list}`]}`,
    href: `${base}/docs/all-${list}/#${row.id}`,
    // An id is no title: among those, actions for scripts alone would stand before the page that explains the thing.
    texts: [
      [row.title, ...(row.names ?? []).map((one) => one.name)].join(' '),
      `${row.id} ${row.words ?? ''}`,
      plain([row.help, ...[...(row.options ?? []), ...(row.arguments ?? []), ...(row.payload ?? [])].map((one) => `${one.name} ${one.help}`)].filter(Boolean).join(' ')),
    ],
  }))
);

export const GET = () => new Response(JSON.stringify([...written, ...opening, ...listed]));
