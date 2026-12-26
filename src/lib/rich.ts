import { base } from './base';

/** What stands in a text beside plain words: a link to a page of ours, code in backticks, keys, and our own name. */
const PARTS =
  /(\[[^\]]+\]\(\/[^)]*\)|`[^`]+`|(?:(?:Ctrl|Shift|Alt|Command|Option)\+)+(?:[A-Za-z]{2,}|[^\s.;:)])|\bF\d+\b|\b(?:Escape|Enter)\b(?! (?:a|an|the|your|how|names|what|which|one|each)\b)|\bori-term\b)/;

const safe = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** A name is not broken at a hyphen, where it reads as another. A long one goes on after a slash or a space. */
const whole = (text: string) =>
  text.length > 30
    ? text.split(/(?<=[/\\ ])/).map((one) => (one.length > 30 ? safe(one) : `<span class="whole">${safe(one)}</span>`)).join('<wbr>')
    : `<span class="whole">${safe(text)}</span>`;

/** A text as HTML. Within a link there can be no other, so there a page that is named is only its name. */
export function rich(text: string, links = true): string {
  return text
    .split(PARTS)
    .map((one, i) => {
      if (i % 2 === 0) return safe(one);
      if (one.startsWith('`')) return `<code>${whole(one.slice(1, -1))}</code>`;
      if (one.startsWith('[')) {
        const [name, to] = one.slice(1, -1).split('](');
        return links ? `<a href="${base}${safe(to)}">${safe(name)}</a>` : safe(name);
      }
      return one === 'ori-term' ? whole(one) : `<kbd>${safe(one)}</kbd>`;
    })
    .join('');
}

/** The same without any marks, for search engines and for what is read aloud. */
export const plain = (text: string) => text.replace(/\[([^\]]+)\]\(\/[^)]*\)/g, '$1').replaceAll('`', '');
