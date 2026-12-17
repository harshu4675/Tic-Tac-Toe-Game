const INTERRUPTION_TEMPLATES = {
  hinglish: [
    ({ appName }) => `Bro, ab kitni ${appName} reels dekhega?`,
    () => 'Scroll karna band kar, kaam kar.',
    ({ minutesUsed }) => `Bas kar bhai, ${minutesUsed} minute already nikal gaye.`,
    ({ appName }) => `${appName} tere goals pure nahi karega. Close kar abhi.`,
    ({ minutesUsed, limit }) => `Limit ${limit} min thi, tu ${minutesUsed} min pahunch gaya. Band kar.`,
    () => 'Ek aur reel dekhne se kal ka kaam khatam nahi hoga.'
  ],
  en: [
    ({ minutesUsed }) => `Your 5-minute break just turned into ${Math.max(minutesUsed, 15)} minutes.`,
    () => 'Go back to your actual goals.',
    ({ appName, limit }) => `${appName} daily target (${limit}m) is exhausted. Close the app now.`,
    ({ appName }) => `You have seen enough ${appName} for today. Nothing life-changing is in the next swipe.`,
    ({ minutesUsed }) => `${minutesUsed} minutes gone to autoplay. Reclaim the rest of your hour.`,
    () => 'The algorithm has infinite content. You do not have infinite time.'
  ]
};

export function pickLocalInterruptionMessage({
  appName = 'Instagram',
  minutesUsed = 25,
  limit = 20,
  language = 'mixed',
  intensity = 'annoying'
}) {
  const safeMinutes = Math.round(Number(minutesUsed) || 0);
  const safeLimit = Math.round(Number(limit) || 20);
  let pool = [];
  if (language === 'hinglish') {
    pool = INTERRUPTION_TEMPLATES.hinglish;
  } else if (language === 'en') {
    pool = INTERRUPTION_TEMPLATES.en;
  } else {
    pool = [...INTERRUPTION_TEMPLATES.hinglish, ...INTERRUPTION_TEMPLATES.en];
  }

  const template = pool[Math.floor(Math.random() * pool.length)];
  const baseMessage = template({ appName, minutesUsed: safeMinutes, limit: safeLimit });

  if (intensity === 'relentless') {
    return `${baseMessage} Strict focus protection is active.`;
  }
  return baseMessage;
}

function extractMentionedMinutes(text) {
  const hourMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:hr|hrs|hour|hours)/i);
  if (hourMatch) return Math.round(parseFloat(hourMatch[1]) * 60);
  const minMatch = text.match(/(\d+)\s*(?:min|mins|minute|minutes)/i);
  if (minMatch) return parseInt(minMatch[1], 10);
  return null;
}

function extractMentionedApp(text, targets = []) {
  const lower = text.toLowerCase();
  const known = [
    ...targets.map((t) => ({ key: t.appKey, name: t.appName })),
    { key: 'instagram', name: 'Instagram' },
    { key: 'youtube', name: 'YouTube' },
    { key: 'tiktok', name: 'TikTok' },
    { key: 'facebook', name: 'Facebook' },
    { key: 'reddit', name: 'Reddit' }
  ];
  return known.find((item) => lower.includes(item.name.toLowerCase()) || lower.includes(item.key)) || null;
}

export function generateLocalAssistantReply({
  userMessage = '',
  personality = 'blunt_coach',
  stats = null
}) {
  const text = String(userMessage || '').trim();
  const lower = text.toLowerCase();
  const targets = stats?.targets || [];
  const totalMinutesToday = Math.round(stats?.totalScrollingMinutesToday || 0);
  const dailyAllowance = Math.round(stats?.totalDailyAllowanceMinutes || 45);
  const focusScore = stats?.focusScore ?? null;
  const streakDays = stats?.streakDays ?? 0;

  const mentionedMinutes = extractMentionedMinutes(text);
  const mentionedApp = extractMentionedApp(text, targets);

  const tonePrefix = {
    blunt_coach: '',
    sarcastic_cat: 'Milo is staring at your screen time log. ',
    calm_mentor: 'Let us reset calmly and practically. ',
    drill_sergeant: 'Attention. Status report: '
  }[personality] || '';

  if (mentionedMinutes && (lower.includes('wasted') || lower.includes('spent') || lower.includes('scrolled'))) {
    const recommendedLimit = Math.max(15, Math.min(60, Math.round(mentionedMinutes * 0.4 / 5) * 5));
    const appLabel = mentionedApp ? mentionedApp.name : 'short-form feeds';
    return {
      reply: `${tonePrefix}You spent ${mentionedMinutes} minutes scrolling ${appLabel}. Let us reduce tomorrow's limit to ${recommendedLimit} minutes, enable Focus Challenge dismissal, and schedule a 25-minute Strict Focus block right now to protect the rest of your day.`,
      suggestedAction: mentionedApp
        ? {
            type: 'update_target',
            appKey: mentionedApp.key,
            appName: mentionedApp.name,
            recommendedDailyLimitMinutes: recommendedLimit
          }
        : null
    };
  }

  if (lower.includes('summary') || lower.includes('today') || lower.includes('how am i doing') || lower.includes('report')) {
    if (!stats) {
      return {
        reply: `${tonePrefix}Usage context sharing is currently turned off in your Privacy Settings. Enable AI usage context if you want me to analyze today's exact numbers, or tell me how many minutes you spent scrolling and I will calculate a tighter target.`,
        suggestedAction: null
      };
    }
    const topApp = [...targets].sort((a, b) => (b.minutesUsedToday || 0) - (a.minutesUsedToday || 0))[0];
    const remaining = Math.max(0, dailyAllowance - totalMinutesToday);
    const topNote = topApp && topApp.minutesUsedToday > 0
      ? `Your biggest distraction today is ${topApp.appName} at ${Math.round(topApp.minutesUsedToday)}m (limit ${topApp.dailyLimitMinutes}m). `
      : 'No distracting app has exceeded its threshold yet. ';
    return {
      reply: `${tonePrefix}Today you have logged ${totalMinutesToday}m of scrolling against your ${dailyAllowance}m budget (${remaining}m remaining). Focus score: ${focusScore}/100. Current streak: ${streakDays} days. ${topNote}Start a 25-minute focus block to lock in your momentum.`,
      suggestedAction: topApp && topApp.minutesUsedToday > topApp.dailyLimitMinutes
        ? {
            type: 'update_target',
            appKey: topApp.appKey,
            appName: topApp.appName,
            recommendedDailyLimitMinutes: Math.max(10, topApp.dailyLimitMinutes - 5)
          }
        : null
    };
  }

  if (lower.includes('roast') || lower.includes('motivate') || lower.includes('stop me') || lower.includes('cant stop')) {
    const appLabel = mentionedApp ? mentionedApp.name : 'Reels and Shorts';
    const roast = pickLocalInterruptionMessage({
      appName: appLabel,
      minutesUsed: totalMinutesToday || 35,
      limit: dailyAllowance,
      language: 'mixed',
      intensity: 'annoying'
    });
    return {
      reply: `${tonePrefix}${roast} Put your phone face down for the next 20 minutes and finish one concrete task before opening any feed again.`,
      suggestedAction: null
    };
  }

  if (lower.includes('target') || lower.includes('limit') || lower.includes('recommend')) {
    const worstTarget = [...targets].sort((a, b) => (b.percentDailyUsed || 0) - (a.percentDailyUsed || 0))[0];
    if (worstTarget) {
      const nextLimit = Math.max(10, Math.round((worstTarget.dailyLimitMinutes * 0.8) / 5) * 5);
      return {
        reply: `${tonePrefix}Based on your current targets, tightening ${worstTarget.appName} from ${worstTarget.dailyLimitMinutes}m to ${nextLimit}m daily with Strict Mode during work hours will cut automatic feed opens sharply.`,
        suggestedAction: {
          type: 'update_target',
          appKey: worstTarget.appKey,
          appName: worstTarget.appName,
          recommendedDailyLimitMinutes: nextLimit
        }
      };
    }
  }

  return {
    reply: `${tonePrefix}Keep friction high on your highest-temptation apps. ${
      stats
        ? `Right now you have used ${totalMinutesToday}m of your ${dailyAllowance}m daily scrolling budget (Focus Score: ${focusScore}/100). `
        : ''
    }Tell me how much time you spent on an app, ask for today's focus summary, or trigger a quick intervention whenever you catch yourself doomscrolling.`,
    suggestedAction: null
  };
}

export function buildDailyFocusInsights({
  targets = [],
  totalScrollingMinutesToday = 0,
  totalDailyAllowanceMinutes = 45,
  focusScore = 80,
  streakDays = 0,
  completedFocusSessionsToday = 0
}) {
  const insights = [];
  const remaining = Math.max(0, Math.round(totalDailyAllowanceMinutes - totalScrollingMinutesToday));
  const sortedByUsage = [...targets].sort((a, b) => (b.minutesUsedToday || 0) - (a.minutesUsedToday || 0));
  const topApp = sortedByUsage[0];

  if (totalScrollingMinutesToday > totalDailyAllowanceMinutes) {
    const overage = Math.round(totalScrollingMinutesToday - totalDailyAllowanceMinutes);
    insights.push({
      id: 'budget_exceeded',
      severity: 'high',
      title: 'Daily scrolling budget exceeded',
      summary: `You are ${overage}m over your ${totalDailyAllowanceMinutes}m total allowance. Activate Strict Mode or Male Cat shield for the remainder of the day.`,
      recommendation: topApp
        ? {
            type: 'update_target',
            appKey: topApp.appKey,
            appName: topApp.appName,
            recommendedDailyLimitMinutes: Math.max(10, Math.round((topApp.dailyLimitMinutes * 0.75) / 5) * 5)
          }
        : null
    });
  } else {
    insights.push({
      id: 'budget_status',
      severity: 'normal',
      title: `${remaining}m remaining in daily budget`,
      summary: `You have logged ${Math.round(totalScrollingMinutesToday)}m across tracked apps. Focus score stands at ${focusScore}/100.`,
      recommendation: null
    });
  }

  if (topApp && topApp.minutesUsedToday > 0) {
    const suggested = Math.max(10, Math.round((Math.max(topApp.dailyLimitMinutes, topApp.minutesUsedToday) * 0.75) / 5) * 5);
    insights.push({
      id: 'top_distraction',
      severity: topApp.dailyExceeded ? 'high' : 'medium',
      title: `Primary distraction: ${topApp.appName}`,
      summary: `${topApp.appName} accounts for ${Math.round(topApp.minutesUsedToday)}m today against a ${topApp.dailyLimitMinutes}m cap.`,
      recommendation:
        topApp.percentDailyUsed >= 80 && suggested < topApp.dailyLimitMinutes
          ? {
              type: 'update_target',
              appKey: topApp.appKey,
              appName: topApp.appName,
              recommendedDailyLimitMinutes: suggested
            }
          : null
    });
  }

  insights.push({
    id: 'habit_momentum',
    severity: 'normal',
    title: streakDays > 0 ? `${streakDays}-day focus streak active` : 'Build day one of your focus streak',
    summary:
      completedFocusSessionsToday > 0
        ? `You completed ${completedFocusSessionsToday} focus session${completedFocusSessionsToday === 1 ? '' : 's'} today. Protect the streak by finishing under ${totalDailyAllowanceMinutes}m.`
        : 'Complete one 25-minute focus session today to strengthen your focus score and establish your daily streak.',
    recommendation: null
  });

  return insights;
}
