export const THEME_TOKENS = {
  light: {
    surface: '#FFFFFF',
    surfaceSubtle: '#FAFAFA',
    surfaceElevated: '#FFFFFF',
    surfaceMuted: '#F4F4F5',
    ink: '#09090B',
    inkSecondary: '#52525B',
    inkMuted: '#71717A',
    inkInverse: '#FAFAFA',
    border: '#E4E4E7',
    borderStrong: '#D4D4D8',
    accent: '#18181B',
    accentFg: '#FFFFFF',
    statusOk: '#15803D',
    statusWarn: '#B45309',
    statusDanger: '#B91C1C'
  },
  dark: {
    surface: '#09090B',
    surfaceSubtle: '#111114',
    surfaceElevated: '#18181B',
    surfaceMuted: '#27272A',
    ink: '#FAFAFA',
    inkSecondary: '#A1A1AA',
    inkMuted: '#71717A',
    inkInverse: '#09090B',
    border: '#27272A',
    borderStrong: '#3F3F46',
    accent: '#FAFAFA',
    accentFg: '#09090B',
    statusOk: '#4ADE80',
    statusWarn: '#FBBF24',
    statusDanger: '#F87171'
  }
};

export const CAT_EXPRESSIONS = {
  staring: {
    eyelidOffset: 0,
    pupilScale: 1,
    browTilt: 2,
    mouthPath: 'M84 114 Q100 112 116 114',
    earTilt: 0,
    label: 'Unblinking Stare'
  },
  judging: {
    eyelidOffset: 7,
    pupilScale: 0.85,
    browTilt: 9,
    mouthPath: 'M86 117 Q100 110 114 117',
    earTilt: -6,
    label: 'Deep Judgment'
  },
  pacing: {
    eyelidOffset: 4,
    pupilScale: 1.05,
    browTilt: 6,
    mouthPath: 'M88 115 L112 115',
    earTilt: 5,
    label: 'Pacing Patrol'
  },
  relentless: {
    eyelidOffset: 10,
    pupilScale: 0.72,
    browTilt: 14,
    mouthPath: 'M84 119 Q100 107 116 119',
    earTilt: -10,
    label: 'Zero Tolerance'
  }
};

export const OBJECT_VECTOR_SPECS = {
  traffic_cone: {
    viewBox: '0 0 120 120',
    paths: [
      'M60 14 L88 94 L32 94 Z',
      'M20 94 L100 94 L104 106 L16 106 Z',
      'M48 48 L72 48 L76 60 L44 60 Z',
      'M40 72 L80 72 L84 82 L36 82 Z'
    ]
  },
  brick_wall: {
    viewBox: '0 0 120 120',
    paths: [
      'M14 26 H106 V98 H14 Z',
      'M14 50 H106',
      'M14 74 H106',
      'M46 26 V50',
      'M78 26 V50',
      'M32 50 V74',
      'M64 50 V74',
      'M92 50 V74',
      'M46 74 V98',
      'M78 74 V98'
    ]
  },
  alarm_clock: {
    viewBox: '0 0 120 120',
    paths: [
      'M60 28 A34 34 0 1 0 60.01 28 Z',
      'M24 28 L38 18',
      'M96 28 L82 18',
      'M60 40 V62 L76 70',
      'M34 94 L24 106',
      'M86 94 L96 106'
    ]
  },
  stop_sign: {
    viewBox: '0 0 120 120',
    paths: [
      'M40 16 H80 L104 40 V80 L80 104 H40 L16 80 V40 Z',
      'M45 25 H75 L95 45 V75 L75 95 H45 L25 75 V45 Z',
      'M40 60 H80'
    ]
  },
  hourglass: {
    viewBox: '0 0 120 120',
    paths: [
      'M28 18 H92',
      'M28 102 H92',
      'M36 18 V32 L60 60 L84 32 V18',
      'M36 102 V88 L60 60 L84 88 V102',
      'M48 88 H72'
    ]
  },
  padlock: {
    viewBox: '0 0 120 120',
    paths: [
      'M30 52 H90 V102 H30 Z',
      'M42 52 V36 A18 18 0 0 1 78 36 V52',
      'M60 68 V84'
    ]
  },
  task_clipboard: {
    viewBox: '0 0 120 120',
    paths: [
      'M26 22 H94 V104 H26 Z',
      'M44 14 H76 V28 H44 Z',
      'M40 46 H80',
      'M40 64 H80',
      'M40 82 H68'
    ]
  },
  do_not_disturb_bar: {
    viewBox: '0 0 120 120',
    paths: [
      'M18 32 H102 V88 H18 Z',
      'M18 48 L34 32',
      'M18 76 L62 32',
      'M38 88 L94 32',
      'M68 88 L102 54'
    ]
  }
};
