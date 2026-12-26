/** Finds as the app's own search over its settings does: each word has to stand somewhere, in any order, as a part of a word too. */

/** Some words are written in two ways. */
const same = (text: string) => text.toLowerCase().replaceAll('colou', 'colo').replaceAll('centre', 'center').replaceAll('imise', 'imize');

/** Texts to search in, the most telling first. */
export const parts = (texts: string[]) => texts.map(same);

/** Tells of the texts of one thing how far down it belongs among what was found: null if a word is missing, and
 *  first if all are in its first text. There is nothing to look for in blanks. */
export function finder(wanted: string): ((texts: string[]) => number | null) | null {
  const words = same(wanted).split(/\s+/).filter(Boolean);
  if (!words.length) return null;
  return (texts) => {
    let sum = 0;
    for (const word of words) {
      const at = texts.findIndex((text) => text.includes(word));
      if (at < 0) return null;
      sum += at;
    }
    return sum;
  };
}
