export const INTERRUPTION_MODES = [
  {
    id: 'male_cat',
    name: 'Male Cat Mode',
    shortLabel: 'Male Cat',
    description: 'An unblinking, deeply judgmental male cat stares, paces across the screen, and refuses to leave until you close the feed.',
    requiresChallenge: false,
    platformSupport: {
      android: 'Native SYSTEM_ALERT_WINDOW floating & fullscreen overlay with animated cat gaze',
      ios: 'Native ManagedSettings ShieldConfiguration with custom cat icon and roast copy + in-app interactive cat view',
      web: 'Interactive cursor-tracking & pacing cat overlay'
    }
  },
  {
    id: 'random_object',
    name: 'Random Object Mode',
    shortLabel: 'Random Objects',
    description: 'Stubborn visual blockers from the shared object registry clutter the viewport and demand deliberate clicks or focus return.',
    requiresChallenge: false,
    platformSupport: {
      android: 'Native overlay spawning non-repeating blocking objects over target apps',
      ios: 'Rotating ShieldConfiguration visuals & captions via App Group anti-repeat queue',
      web: 'Multi-object interactive obstruction overlay'
    }
  },
  {
    id: 'fullscreen_shield',
    name: 'Fullscreen Shield Mode',
    shortLabel: 'Fullscreen Shield',
    description: 'A stark monochrome lockout screen displaying wasted scroll minutes, remaining budget, and cooldown lock.',
    requiresChallenge: false,
    platformSupport: {
      android: 'Full-viewport non-dismissible overlay shield',
      ios: 'System ManagedSettings fullscreen ShieldConfiguration',
      web: 'Full-viewport distraction lockout shield'
    }
  },
  {
    id: 'ai_roast',
    name: 'AI Roast Mode',
    shortLabel: 'AI Roast',
    description: 'Sharp, personalized reality checks generated from your configured AI provider or local Hinglish and English fallback templates.',
    requiresChallenge: false,
    platformSupport: {
      android: 'Native overlay banner + roast card with voice-tone personality',
      ios: 'Dynamic ShieldConfiguration title/subtitle synced from App Group roast queue',
      web: 'Live roast intervention sheet with instant focus redirect'
    }
  },
  {
    id: 'focus_challenge',
    name: 'Focus Challenge Mode',
    shortLabel: 'Focus Challenge',
    description: 'Locks access until you finish a deliberate micro-task such as typing a pledge, solving arithmetic, or holding a reset breath.',
    requiresChallenge: true,
    platformSupport: {
      android: 'Native challenge modal inside overlay or ScrollBlock launch intent',
      ios: 'ShieldAction deep-link into ScrollBlock AI interactive challenge unlock',
      web: 'Live verified Focus Challenge overlay'
    }
  },
  {
    id: 'random',
    name: 'Random Interruption Mode',
    shortLabel: 'Random Mix',
    description: 'Cycles unpredictably across all interruption modes with anti-repeat memory so your brain cannot adapt to the friction.',
    requiresChallenge: false,
    platformSupport: {
      android: 'Rotates native overlays and challenge locks dynamically',
      ios: 'Rotates ShieldConfiguration variants and deep-link challenges dynamically',
      web: 'Rotates all interactive web interruption modes dynamically'
    }
  }
];

export const OBJECT_REGISTRY = [
  {
    id: 'traffic_cone',
    label: 'Roadblock Cone',
    illustrationKey: 'traffic_cone',
    behavior: 'sticky',
    dismissClicksRequired: 3,
    caption: 'Construction zone ahead. Your attention span is under repair.'
  },
  {
    id: 'brick_wall',
    label: 'Concrete Wall',
    illustrationKey: 'brick_wall',
    behavior: 'grow',
    dismissClicksRequired: 4,
    caption: 'Dead end. There is nothing new at the bottom of this feed.'
  },
  {
    id: 'alarm_clock',
    label: 'Persistent Alarm',
    illustrationKey: 'alarm_clock',
    behavior: 'bounce',
    dismissClicksRequired: 3,
    caption: 'Time audit: those five minutes expired a while ago.'
  },
  {
    id: 'stop_sign',
    label: 'Hard Stop Plate',
    illustrationKey: 'stop_sign',
    behavior: 'sticky',
    dismissClicksRequired: 3,
    caption: 'Full stop. Switch back to what actually matters today.'
  },
  {
    id: 'hourglass',
    label: 'Draining Hourglass',
    illustrationKey: 'hourglass',
    behavior: 'drift',
    dismissClicksRequired: 3,
    caption: 'Watch your free afternoon turn into three-second clips.'
  },
  {
    id: 'padlock',
    label: 'Discipline Lock',
    illustrationKey: 'padlock',
    behavior: 'grow',
    dismissClicksRequired: 4,
    caption: 'Access restricted by your own past self who wanted better.'
  },
  {
    id: 'task_clipboard',
    label: 'Unfinished Checklist',
    illustrationKey: 'task_clipboard',
    behavior: 'drift',
    dismissClicksRequired: 2,
    caption: 'Your real tasks are still sitting here waiting.'
  },
  {
    id: 'do_not_disturb_bar',
    label: 'Hazard Barricade',
    illustrationKey: 'do_not_disturb_bar',
    behavior: 'bounce',
    dismissClicksRequired: 4,
    caption: 'Scrolling hazard detected. Clear the lane and return to work.'
  }
];

export function selectNonRepeatingItems(pool, recentIds = [], count = 1, windowSize = 3) {
  if (!Array.isArray(pool) || pool.length === 0) return [];
  const avoidSet = new Set((recentIds || []).slice(-windowSize));
  let candidates = pool.filter((item) => !avoidSet.has(item.id));
  if (candidates.length < count) {
    candidates = [...pool];
  }

  const chosen = [];
  const working = [...candidates];
  while (chosen.length < Math.min(count, working.length)) {
    const idx = Math.floor(Math.random() * working.length);
    chosen.push(working.splice(idx, 1)[0]);
  }
  return chosen;
}

export function resolveEffectiveMode(activeMode, recentModeIds = []) {
  const concreteModes = INTERRUPTION_MODES.filter((m) => m.id !== 'random');
  if (activeMode && activeMode !== 'random') {
    return concreteModes.find((m) => m.id === activeMode) || concreteModes[0];
  }
  const [selected] = selectNonRepeatingItems(concreteModes, recentModeIds, 1, 2);
  return selected || concreteModes[0];
}

export function selectObjectsForInterruption({
  disabledObjectIds = [],
  recentObjectIds = [],
  intensity = 'annoying',
  recentWindowSize = 3
}) {
  const disabledSet = new Set(disabledObjectIds || []);
  const enabledPool = OBJECT_REGISTRY.filter((obj) => !disabledSet.has(obj.id));
  const pool = enabledPool.length > 0 ? enabledPool : OBJECT_REGISTRY;
  const count = intensity === 'relentless' ? 4 : intensity === 'annoying' ? 3 : 2;
  return selectNonRepeatingItems(pool, recentObjectIds, count, recentWindowSize);
}

export function buildCatBehavior({ intensity = 'annoying', catPersona = {} }) {
  const expressionByIntensity = {
    mild: 'staring',
    annoying: catPersona.movementEnabled !== false ? 'pacing' : 'judging',
    relentless: 'relentless'
  };
  return {
    name: 'Milo (Chief Anti-Scroll Inspector)',
    expression: expressionByIntensity[intensity] || 'judging',
    staringEnabled: catPersona.staringEnabled !== false,
    movementEnabled: catPersona.movementEnabled !== false,
    paceSpeedMs: intensity === 'relentless' ? 2400 : intensity === 'annoying' ? 3800 : 5400,
    minimumLockSeconds: intensity === 'relentless' ? 15 : intensity === 'annoying' ? 10 : 5
  };
}
