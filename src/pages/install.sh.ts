import release from '../data/release.json';
import { fill } from '../lib/texts-fill';
import { texts } from '../lib/texts';

/** Old instructions pipe this into a shell. It runs the installer of the release, or says that there is none, and changes nothing by itself. */
export function GET() {
  const words = texts('script');
  const places = { address: 'https://oriterm.com/install/', earlier: 'https://github.com/upstat-io/ori-term/releases' };
  const say = (one: string) => `echo '${fill(words[`${one}.message`], places).replace(/'/g, `'\\''`)}' >&2`;
  const files = release.files as { system: string; archive: boolean; url: string; sha256: string }[];
  const file = files.find((f) => f.system === 'linux' && !f.archive);
  const lines = file
    ? // In a function, so that a download that breaks off runs nothing.
      `
install() {
  if [ "$(uname -s) $(uname -m)" != "Linux x86_64" ]; then
    ${say('other')}
    return 1
  fi
  folder=$(mktemp -d) || return 1
  trap 'rm -rf "$folder"' EXIT
  trap 'exit 1' HUP INT TERM
  if ! curl -fsSL -o "$folder/ori-term.sh" '${file.url}' && ! wget -qO "$folder/ori-term.sh" '${file.url}'; then
    ${say('fetch')}
    return 1
  fi
  if ! echo '${file.sha256}  '"$folder/ori-term.sh" | sha256sum -c - >/dev/null 2>&1; then
    ${say('sum')}
    return 1
  fi
  sh "$folder/ori-term.sh" "$@"
}
install "$@"`.split('\n')
    : [say('nothing'), say('news'), say('earlier'), 'exit 1'];
  return new Response(['#!/bin/sh', ...lines, ''].join('\n'));
}
