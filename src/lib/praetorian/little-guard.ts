export type Pose = 'peek' | 'haul' | 'stand' | 'stepLeft' | 'stepRight' | 'fixHelmet' | 'lookUp' | 'salute' | 'duty' | 'blink';

// The nose runs down two rows so there's still a helmet when he shuts his eyes.
export const LITTLE_GUARD: Record<Pose, readonly string[]> = {
  peek: [
    '       ',
    '       ',
    '       ',
    ' \\|||/ ',
    ' [oTo] ',
  ],
  haul: [
    '       ',
    ' \\|||/ ',
    ' [oTo] ',
    '/_\\|/_\\',
    'm (O) m',
  ],
  stand: [
    ' \\|||/ ',
    ' [oTo] ',
    '/_\\|/_\\',
    'U (O) U',
    ' _/ \\_ ',
  ],
  stepLeft: [
    ' \\|||/ ',
    ' [oTo] ',
    '/_\\|/_\\',
    '/ (O) \\',
    '_/  |_ ',
  ],
  stepRight: [
    ' \\|||/ ',
    ' [oTo] ',
    '/_\\|/_\\',
    '\\ (O) /',
    ' _|  \\_',
  ],
  fixHelmet: [
    ' \\|||/ ',
    'o[oTo]o',
    '\\_\\|/_/',
    '  (O)  ',
    ' _/ \\_ ',
  ],
  lookUp: [
    ' \\|||/ ',
    ' [^T^] ',
    '/_\\|/_\\',
    'U (O) U',
    ' _/ \\_ ',
  ],
  salute: [
    ' \\|||/ ',
    '/[oTo] ',
    '\\_\\|/_\\',
    '  (O) |',
    ' _| |_ ',
  ],
  duty: [
    ' \\|||/ ',
    ' [oTo] ',
    '/_\\|/_\\',
    '| (O) |',
    ' _| |_ ',
  ],
  blink: [
    ' \\|||/ ',
    ' [-T-] ',
    '/_\\|/_\\',
    '| (O) |',
    ' _| |_ ',
  ],
};
