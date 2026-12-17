export const CHALLENGE_TYPES = [
  {
    id: 'typing_pledge',
    label: 'Deliberate Pledge',
    description: 'Type an anti-scrolling commitment verbatim without pasting.'
  },
  {
    id: 'math_sprint',
    label: 'Mental Reset Math',
    description: 'Solve a quick arithmetic prompt to break autopilot scrolling.'
  },
  {
    id: 'breathing_hold',
    label: 'Stillness Hold',
    description: 'Hold the focus reset button continuously for several seconds.'
  },
  {
    id: 'goal_reflection',
    label: 'Goal Check-In',
    description: 'Write the concrete task you should be working on instead.'
  },
  {
    id: 'tap_sequence',
    label: 'Ordered Tap Sequence',
    description: 'Tap the numbered focus nodes in exact ascending order.'
  }
];

const PLEDGE_PHRASES = {
  mild: [
    'I choose my focus over endless scrolling',
    'My goals deserve more time than short videos'
  ],
  annoying: [
    'I am closing this feed to work on my real priorities right now',
    'Another thirty seconds of reels will not move my life forward'
  ],
  relentless: [
    'I acknowledge that I exceeded my limit and I am deliberately returning to focused work immediately'
  ]
};

export function generateChallengeSpec({ type = 'typing_pledge', difficulty = 'annoying', appName = 'this app' }) {
  const safeDifficulty = ['mild', 'annoying', 'relentless'].includes(difficulty) ? difficulty : 'annoying';

  if (type === 'math_sprint') {
    const maxA = safeDifficulty === 'relentless' ? 49 : safeDifficulty === 'annoying' ? 29 : 15;
    const maxB = safeDifficulty === 'relentless' ? 19 : safeDifficulty === 'annoying' ? 12 : 9;
    const a = Math.floor(Math.random() * maxA) + 12;
    const b = Math.floor(Math.random() * maxB) + 4;
    const c = Math.floor(Math.random() * 15) + 5;
    const expression = safeDifficulty === 'mild' ? `${a} + ${b}` : `(${a} + ${b}) + ${c}`;
    const expected = safeDifficulty === 'mild' ? a + b : a + b + c;
    return {
      challengeType: 'math_sprint',
      difficulty: safeDifficulty,
      title: 'Break Autopilot: Arithmetic Check',
      prompt: `Solve to step away from ${appName}: ${expression} = ?`,
      clientData: { expression },
      verificationRule: { kind: 'exact_number', expected }
    };
  }

  if (type === 'breathing_hold') {
    const holdSeconds = safeDifficulty === 'relentless' ? 12 : safeDifficulty === 'annoying' ? 8 : 5;
    return {
      challengeType: 'breathing_hold',
      difficulty: safeDifficulty,
      title: 'Dopamine Reset Hold',
      prompt: `Press and hold the focus bar continuously for ${holdSeconds} seconds without releasing.`,
      clientData: { requiredSeconds: holdSeconds },
      verificationRule: { kind: 'min_hold_seconds', minSeconds: holdSeconds }
    };
  }

  if (type === 'goal_reflection') {
    const minChars = safeDifficulty === 'relentless' ? 35 : safeDifficulty === 'annoying' ? 20 : 12;
    return {
      challengeType: 'goal_reflection',
      difficulty: safeDifficulty,
      title: 'Return-to-Goal Statement',
      prompt: `Name the specific task you are switching back to after leaving ${appName} (at least ${minChars} characters).`,
      clientData: { minChars },
      verificationRule: { kind: 'min_meaningful_length', minChars }
    };
  }

  if (type === 'tap_sequence') {
    const count = safeDifficulty === 'relentless' ? 6 : safeDifficulty === 'annoying' ? 5 : 4;
    const ordered = Array.from({ length: count }, (_, i) => i + 1);
    const shuffled = [...ordered].sort(() => Math.random() - 0.5);
    return {
      challengeType: 'tap_sequence',
      difficulty: safeDifficulty,
      title: 'Deliberate Sequence Unlock',
      prompt: `Tap numbers 1 through ${count} in exact ascending order.`,
      clientData: { nodes: shuffled, count },
      verificationRule: { kind: 'ordered_sequence', expected: ordered }
    };
  }

  const phrases = PLEDGE_PHRASES[safeDifficulty] || PLEDGE_PHRASES.annoying;
  const targetPhrase = phrases[Math.floor(Math.random() * phrases.length)];
  return {
    challengeType: 'typing_pledge',
    difficulty: safeDifficulty,
    title: 'Type Focus Commitment',
    prompt: `Type this sentence exactly to dismiss the ${appName} shield:`,
    clientData: { targetPhrase },
    verificationRule: { kind: 'exact_text', expected: targetPhrase }
  };
}

export function verifyChallengeResponse(verificationRule, response) {
  if (!verificationRule) return { passed: false, feedback: 'Invalid challenge rule.' };

  switch (verificationRule.kind) {
    case 'exact_text': {
      const normalizedExpected = String(verificationRule.expected).trim().toLowerCase().replace(/\s+/g, ' ');
      const normalizedActual = String(response || '').trim().toLowerCase().replace(/\s+/g, ' ');
      if (normalizedActual === normalizedExpected) {
        return { passed: true, feedback: 'Commitment accepted. Returning you to focus.' };
      }
      return { passed: false, feedback: 'Sentence does not match exactly. Slow down and type it carefully.' };
    }
    case 'exact_number': {
      const numeric = Number(String(response).trim());
      if (!Number.isNaN(numeric) && numeric === Number(verificationRule.expected)) {
        return { passed: true, feedback: 'Autopilot interrupted. Good.' };
      }
      return { passed: false, feedback: 'Incorrect answer. Recalculate to unlock.' };
    }
    case 'min_hold_seconds': {
      const held = typeof response === 'object' && response !== null ? Number(response.heldSeconds) : Number(response);
      if (!Number.isNaN(held) && held >= Number(verificationRule.minSeconds)) {
        return { passed: true, feedback: 'Reset complete. Put the feed away.' };
      }
      return { passed: false, feedback: `Hold for the full ${verificationRule.minSeconds} seconds.` };
    }
    case 'min_meaningful_length': {
      const text = String(response || '').trim();
      const uniqueChars = new Set(text.toLowerCase().replace(/\s+/g, '')).size;
      if (text.length >= Number(verificationRule.minChars) && uniqueChars >= 6) {
        return { passed: true, feedback: 'Goal recorded. Go execute it.' };
      }
      return {
        passed: false,
        feedback: `Write a real task with at least ${verificationRule.minChars} characters.`
      };
    }
    case 'ordered_sequence': {
      const expected = verificationRule.expected || [];
      const actual = Array.isArray(response) ? response.map(Number) : [];
      const matched =
        actual.length === expected.length && expected.every((val, idx) => actual[idx] === val);
      if (matched) {
        return { passed: true, feedback: 'Sequence verified. Redirecting to focus.' };
      }
      return { passed: false, feedback: 'Tap the numbers in strict ascending order.' };
    }
    default:
      return { passed: false, feedback: 'Unknown verification rule.' };
  }
}
