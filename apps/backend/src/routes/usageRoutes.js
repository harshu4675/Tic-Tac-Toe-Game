import express from 'express';
import {
  usageLogSchema,
  getDateKey,
  getLastNDaysKeys,
  evaluateTargetStatus
} from '@scrollblock/shared';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { asyncHandler, sendOk } from '../utils/errors.js';
import { repos } from '../db/connection.js';
import { ensureUserDefaults } from '../services/userBootstrapService.js';
import { emitToUser } from '../realtime/socket.js';

const router = express.Router();

router.use(requireAuth);

router.post(
  '/log',
  validateBody(usageLogSchema),
  asyncHandler(async (req, res) => {
    const uid = req.user.id;
    const { appKey: rawKey, appName, platform, minutesDelta, dateKey: reqDateKey, interruptionsDelta } = req.body;
    const appKey = rawKey.toLowerCase();
    const dateKey = reqDateKey || getDateKey();

    const [{ userPreferences }, target] = await Promise.all([
      ensureUserDefaults(uid),
      repos.appTargets.findOne({ userId: uid, appKey })
    ]);

    const resolvedAppName = appName || target?.appName || appKey;
    const existing = await repos.usageStatistics.findOne({ userId: uid, dateKey, appKey });
    const nextMinutes = Math.round(((existing?.minutesUsed || 0) + minutesDelta) * 10) / 10;

    const weekKeys = getLastNDaysKeys(7);
    const weekDocs = await repos.usageStatistics.find({
      userId: uid,
      appKey,
      dateKey: { $in: weekKeys }
    });
    const prevWeekWithoutToday = weekDocs
      .filter((d) => d.dateKey !== dateKey)
      .reduce((acc, d) => acc + Number(d.minutesUsed || 0), 0);

    const statusEval = target
      ? evaluateTargetStatus({
          target,
          minutesUsedToday: nextMinutes,
          minutesUsedWeek: prevWeekWithoutToday + nextMinutes
        })
      : {
          shouldInterrupt: false,
          warningReached: false,
          dailyExceeded: false,
          status: 'untracked'
        };

    let savedRecord = null;
    if (!userPreferences.privacySettings?.localOnlyMode) {
      savedRecord = await repos.usageStatistics.findOneAndUpdate(
        { userId: uid, dateKey, appKey },
        {
          $set: {
            appName: resolvedAppName,
            platform,
            minutesUsed: nextMinutes,
            limitExceeded: Boolean(statusEval.dailyExceeded || statusEval.weeklyExceeded)
          },
          $inc: {
            sessionsCount: 1,
            interruptionsTriggered: interruptionsDelta || 0
          }
        },
        { upsert: true }
      );
    }

    if (statusEval.warningReached || statusEval.shouldInterrupt) {
      emitToUser(uid, 'usage:threshold', {
        appKey,
        appName: resolvedAppName,
        status: statusEval.status,
        minutesUsedToday: nextMinutes,
        shouldInterrupt: statusEval.shouldInterrupt
      });
    }

    emitToUser(uid, 'usage:updated', { appKey, dateKey, minutesUsed: nextMinutes });

    return sendOk(res, {
      record: savedRecord,
      localOnlySkippedCloudWrite: Boolean(userPreferences.privacySettings?.localOnlyMode),
      evaluation: statusEval
    });
  })
);

router.get(
  '/history',
  asyncHandler(async (req, res) => {
    const uid = req.user.id;
    const days = Math.min(30, Math.max(1, Number(req.query.days || 7)));
    const keys = getLastNDaysKeys(days);
    const records = await repos.usageStatistics.find(
      { userId: uid, dateKey: { $in: keys } },
      { sort: { dateKey: -1 } }
    );

    const byDate = {};
    for (const k of keys) {
      byDate[k] = { dateKey: k, totalMinutes: 0, interruptions: 0, apps: [] };
    }
    for (const r of records) {
      if (!byDate[r.dateKey]) continue;
      byDate[r.dateKey].totalMinutes = Math.round((byDate[r.dateKey].totalMinutes + r.minutesUsed) * 10) / 10;
      byDate[r.dateKey].interruptions += r.interruptionsTriggered || 0;
      byDate[r.dateKey].apps.push({
        appKey: r.appKey,
        appName: r.appName,
        minutesUsed: r.minutesUsed,
        limitExceeded: r.limitExceeded
      });
    }

    return sendOk(res, {
      days,
      todayKey: getDateKey(),
      history: keys.map((k) => byDate[k])
    });
  })
);

router.post(
  '/reset-today',
  asyncHandler(async (req, res) => {
    const uid = req.user.id;
    const todayKey = getDateKey();
    const resDel = await repos.usageStatistics.deleteMany({ userId: uid, dateKey: todayKey });
    emitToUser(uid, 'usage:updated', { dateKey: todayKey, reset: true });
    return sendOk(res, { dateKey: todayKey, clearedRecords: resDel.deletedCount || 0 });
  })
);

export default router;
