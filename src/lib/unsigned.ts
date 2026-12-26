import release from '../data/release.json';
import { texts } from './texts';

const words = texts('install');
const said: Record<string, string> = { windows: words['win_refused.label'], macos: words['mac_refused.label'] };

/** Whether a system stops the app at first, as it is not signed. All that tells of it falls away by itself once ours is. */
export const unsigned = (system: string) => release.unsigned.includes(system) && release.files.some((f) => f.system === system);

/** What stands beside the button of such a system, as a link to the steps for it. */
export const refused = (system: string) => (unsigned(system) ? said[system] : undefined);
