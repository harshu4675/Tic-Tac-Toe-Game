import crypto from 'node:crypto';
import {
  generateLocalAssistantReply,
  pickLocalInterruptionMessage
} from '@scrollblock/shared';
import { repos } from '../../db/connection.js';
import { buildDashboardSnapshot } from '../dashboardService.js';
import { resolveExternalProvider } from './providers.js';

const PERSONALITY_PROMPTS = {
  blunt_coach:
    'You are ScrollBlock AI, a concise, sharp, practical digital focus coach. Never use emojis. Be direct, realistic, and constructive.',
  sarcastic_cat:
    'You are Milo, an unimpressed, sarcastic male cat anti-scrolling inspector inside ScrollBlock AI. Never use emojis. Deliver short, dry, witty accountability remarks.',
  calm_mentor:
    'You are ScrollBlock AI, a calm, minimalist productivity mentor inspired by deep-work practices. Never use emojis. Offer clear, grounded next steps.',
  drill_sergeant:
    'You are ScrollBlock AI in strict accountability mode. Never use emojis. Keep instructions short, disciplined, and immediate.'
};

function stripEmojis(text) {
  return String(text || '').replace(/\p{Extended_Pictographic}/gu, '').trim();
}

export async function generateInterruptionRoast({
  userId,
  appName,
  minutesUsed,
  limit,
  language = 'mixed',
  intensity = 'annoying',
  allowExternalAi = false
}) {
  const fallback = pickLocalInterruptionMessage({
    appName,
    minutesUsed,
    limit,
    language,
    intensity
  });

  if (!allowExternalAi) {
    return { message: fallback, provider: 'local_fallback' };
  }

  const external = resolveExternalProvider();
  if (!external) {
    return { message: fallback, provider: 'local_fallback' };
  }

  try {
    const langInstruction =
      language === 'hinglish'
        ? 'Write in crisp casual Hinglish (Roman Hindi + English).'
        : language === 'mixed'
          ? 'You may use natural Hinglish or sharp English.'
          : 'Write in sharp, concise English.';
    const result = await external.complete({
      systemPrompt: `You generate a single 1-sentence anti-doomscrolling interruption line (max 18 words). Never use emojis. ${langInstruction}`,
      messages: [
        {
          role: 'user',
          content: `App: ${appName}. Minutes used today: ${Math.round(minutesUsed)}. Limit: ${Math.round(limit)}. Intensity: ${intensity}.`
        }
      ]
    });
    return { message: stripEmojis(result.content) || fallback, provider: result.provider };
  } catch {
    return { message: fallback, provider: 'local_fallback' };
  }
}

export async function chatWithAssistant({ userId, conversationId, message, personalityOverride }) {
  const uid = String(userId);
  const snapshot = await buildDashboardSnapshot(uid);
  const userPrefs = snapshot.preferences.user;
  const personality = personalityOverride || userPrefs.aiPersonality || 'blunt_coach';
  const allowContext = Boolean(userPrefs.privacySettings?.allowAiUsageContext);

  const statsContext = allowContext
    ? {
        totalScrollingMinutesToday: snapshot.metrics.totalScrollingMinutesToday,
        totalDailyAllowanceMinutes: snapshot.metrics.totalDailyAllowanceMinutes,
        focusScore: snapshot.metrics.focusScore,
        streakDays: snapshot.metrics.streakDays,
        targets: snapshot.targets.map((t) => ({
          appKey: t.appKey,
          appName: t.appName,
          dailyLimitMinutes: t.dailyLimitMinutes,
          minutesUsedToday: t.minutesUsedToday,
          percentDailyUsed: t.percentDailyUsed
        }))
      }
    : null;

  let conversation = conversationId
    ? await repos.aiConversations.findOne({ _id: conversationId, userId: uid })
    : null;

  if (!conversation) {
    conversation = await repos.aiConversations.create({
      userId: uid,
      title: message.slice(0, 64),
      personality,
      messages: [],
      lastActiveAt: new Date()
    });
  }

  const userEntry = {
    id: crypto.randomUUID(),
    role: 'user',
    content: message,
    provider: 'user',
    contextUsed: allowContext,
    suggestedAction: null,
    createdAt: new Date().toISOString()
  };

  const localDraft = generateLocalAssistantReply({
    userMessage: message,
    personality,
    stats: statsContext
  });

  let assistantContent = localDraft.reply;
  let providerName = 'local_fallback';

  const external = resolveExternalProvider();
  if (external) {
    try {
      const contextBlock = statsContext
        ? `User consented usage summary today: ${JSON.stringify(statsContext)}`
        : 'User has not opted in to share detailed usage statistics; respond based only on their message.';
      const historyWindow = (conversation.messages || []).slice(-6).map((m) => ({
        role: m.role,
        content: m.content
      }));

      const completion = await external.complete({
        systemPrompt: `${PERSONALITY_PROMPTS[personality] || PERSONALITY_PROMPTS.blunt_coach}\n${contextBlock}\nNever claim you can inspect video content or control the OS without user permissions. Keep replies concise (2-4 sentences).`,
        messages: [...historyWindow, { role: 'user', content: message }]
      });
      assistantContent = stripEmojis(completion.content) || localDraft.reply;
      providerName = completion.provider;
    } catch {
      assistantContent = localDraft.reply;
      providerName = 'local_fallback';
    }
  }

  const assistantEntry = {
    id: crypto.randomUUID(),
    role: 'assistant',
    content: assistantContent,
    provider: providerName,
    contextUsed: allowContext,
    suggestedAction: localDraft.suggestedAction || null,
    createdAt: new Date().toISOString()
  };

  const updated = await repos.aiConversations.findOneAndUpdate(
    { _id: conversation._id, userId: uid },
    {
      $set: { personality, lastActiveAt: new Date() },
      $push: { messages: { $each: [userEntry, assistantEntry] } }
    }
  );

  return {
    conversation: updated,
    userMessage: userEntry,
    assistantMessage: assistantEntry,
    contextShared: allowContext
  };
}
