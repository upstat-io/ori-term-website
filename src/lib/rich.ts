import { base } from './base';

/** What stands in a text beside plain words: a link to a page or a folder of ours or its full address, code in backticks, and keys. */
const PARTS =
  /(\[[^\]]+\]\((?:\/|https:)[^)]*\)|https:\/\/oriterm\.com\/[\w/-]*|`[^`]+`|(?:(?:Ctrl|Shift|Alt|Command|Option)\+)+(?:[A-Za-z]{2,}|[^\s.;:)])|\bF\d+\b|\b(?:Escape|Enter)\b(?! (?:a|an|the|your|how|names|what|which|one|each)\b))/;

const safe = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Plain words. A short one with a hyphen stays in one piece: broken there, it reads as two. */
const words = (text: string) =>
  safe(text)
    .replace(/\b[A-Za-z]+(?:-[A-Za-z]+)+\b/g, (one) => (one.length > 20 ? one : `<span class="whole">${one}</span>`))
    // A pair of brackets with nothing in it is one sign to the reader.
    .replace(/([[{(]) ([\]})])/g, '$1&nbsp;$2');

/** A name is not broken at a hyphen, where it reads as another. A long one goes on after a slash or a space. */
const whole = (text: string) =>
  text.length > 30
    ? text.split(/(?<=[/\\ ])/).map((one) => (one.length > 30 ? safe(one) : `<span class="whole">${safe(one)}</span>`)).join('<wbr>')
    : `<span class="whole">${safe(text)}</span>`;

/** A text as HTML. Within a link there can be no other, so there a page that is named is only its name.
 *  `entry` knows the address of what the docs list by a name in code, and `mac` the keys of a Mac for those in the text. */
export function rich(text: string, links = true, entry?: (name: string) => string | undefined, mac?: (keys: string) => string | undefined): string {
  return text
    .split(PARTS)
    .map((one, i, all) => {
      if (i % 2 === 0) return words(one);
      if (one.startsWith('`')) {
        const name = one.slice(1, -1);
        // A letter by itself is a key, as with vi. A slash is one only where it finds something, and else a sign.
        if (/^[A-Za-z]$/.test(name) || (name === '/' && /^ (?:to )?(?:find|search)/.test(all[i + 1] ?? ''))) return `<kbd>${safe(name)}</kbd>`;
        const to = links ? entry?.(name) : undefined;
        return to ? `<a href="${safe(to)}"><code>${whole(name)}</code></a>` : `<code>${whole(name)}</code>`;
      }
      if (one.startsWith('[')) {
        const [name, to] = one.slice(1, -1).split('](');
        return links ? `<a href="${to.startsWith('/') ? base : ''}${safe(to)}">${safe(name)}</a>` : safe(name);
      }
      if (one.startsWith('https:')) {
        return links ? `<a href="${base}${safe(new URL(one).pathname)}">${whole(one)}</a>` : whole(one);
      }
      const other = mac?.(one);
      // A long one that ends the text can stand alone on the last line.
      const last = one.length > 9 && /^\.?$/.test(all.slice(i + 1).join(''));
      return `<kbd${last ? ' data-last' : ''}${other ? ` data-mac="${safe(other)}"` : ''}>${safe(one)}</kbd>`;
    })
    .join('');
}

/** The same without any marks, for search engines and for what is read aloud. */
export const plain = (text: string) => text.replace(/\[([^\]]+)\]\((?:\/|https:)[^)]*\)/g, '$1').replaceAll('`', '');
