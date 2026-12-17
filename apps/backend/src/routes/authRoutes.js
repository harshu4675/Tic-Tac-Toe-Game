import express from 'express';
import bcrypt from 'bcryptjs';
import { registerSchema, loginSchema, refreshTokenSchema } from '@scrollblock/shared';
import { repos } from '../db/connection.js';
import { validateBody } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { authRateLimiter } from '../middleware/security.js';
import { AppError, asyncHandler, sendOk } from '../utils/errors.js';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
  refreshCookieOptions
} from '../utils/tokens.js';
import { ensureUserDefaults } from '../services/userBootstrapService.js';

const router = express.Router();

function serializeUser(user) {
  return {
    id: String(user._id),
    email: user.email,
    displayName: user.displayName,
    createdAt: user.createdAt
  };
}

async function issueSessionTokens(user, req, res) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  const tokenHash = hashToken(refreshToken);
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  const prunedTokens = (user.refreshTokens || [])
    .filter((entry) => new Date(entry.expiresAt).getTime() > Date.now())
    .slice(-4);

  prunedTokens.push({
    tokenHash,
    expiresAt,
    userAgent: String(req.headers['user-agent'] || '').slice(0, 120)
  });

  await repos.users.findOneAndUpdate(
    { _id: user._id },
    { $set: { refreshTokens: prunedTokens, lastLoginAt: new Date() } }
  );

  res.cookie('sb_refresh', refreshToken, refreshCookieOptions());
  return { accessToken, refreshToken };
}

router.post(
  '/register',
  authRateLimiter,
  validateBody(registerSchema),
  asyncHandler(async (req, res) => {
    const { email, password, displayName } = req.body;
    const existing = await repos.users.findOne({ email });
    if (existing) {
      throw new AppError('An account with this email already exists', 409, 'EMAIL_EXISTS');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await repos.users.create({
      email,
      passwordHash,
      displayName,
      refreshTokens: []
    });

    const defaults = await ensureUserDefaults(user._id);
    const tokens = await issueSessionTokens(user, req, res);

    return sendOk(
      res,
      {
        user: serializeUser(user),
        onboardingCompleted: defaults.userPreferences.onboardingCompleted,
        ...tokens
      },
      201
    );
  })
);

router.post(
  '/login',
  authRateLimiter,
  validateBody(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const user = await repos.users.findOne({ email });
    if (!user) {
      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    const defaults = await ensureUserDefaults(user._id);
    const tokens = await issueSessionTokens(user, req, res);

    return sendOk(res, {
      user: serializeUser(user),
      onboardingCompleted: defaults.userPreferences.onboardingCompleted,
      ...tokens
    });
  })
);

router.post(
  '/refresh',
  authRateLimiter,
  validateBody(refreshTokenSchema),
  asyncHandler(async (req, res) => {
    const incomingToken = req.body.refreshToken || req.cookies?.sb_refresh;
    if (!incomingToken) {
      throw new AppError('Refresh token is required', 401, 'MISSING_REFRESH_TOKEN');
    }

    let payload;
    try {
      payload = verifyRefreshToken(incomingToken);
    } catch {
      throw new AppError('Invalid or expired refresh token', 401, 'INVALID_REFRESH_TOKEN');
    }

    const user = await repos.users.findById(payload.sub);
    if (!user) {
      throw new AppError('Account not found', 401, 'UNAUTHORIZED');
    }

    const incomingHash = hashToken(incomingToken);
    const existingTokens = user.refreshTokens || [];
    const matched = existingTokens.find(
      (entry) => entry.tokenHash === incomingHash && new Date(entry.expiresAt).getTime() > Date.now()
    );

    if (!matched) {
      throw new AppError('Refresh token has been revoked', 401, 'REVOKED_REFRESH_TOKEN');
    }

    user.refreshTokens = existingTokens.filter((entry) => entry.tokenHash !== incomingHash);
    const tokens = await issueSessionTokens(user, req, res);

    return sendOk(res, {
      user: serializeUser(user),
      ...tokens
    });
  })
);

router.post(
  '/logout',
  asyncHandler(async (req, res) => {
    const incomingToken = req.body?.refreshToken || req.cookies?.sb_refresh;
    if (incomingToken) {
      try {
        const payload = verifyRefreshToken(incomingToken);
        const tokenHash = hashToken(incomingToken);
        await repos.users.findOneAndUpdate(
          { _id: payload.sub },
          { $pull: { refreshTokens: { tokenHash } } }
        );
      } catch {
        // Token already expired or invalid
      }
    }
    res.clearCookie('sb_refresh', { path: '/api/v1/auth' });
    return sendOk(res, { loggedOut: true });
  })
);

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const [user, defaults] = await Promise.all([
      repos.users.findById(req.user.id),
      ensureUserDefaults(req.user.id)
    ]);
    return sendOk(res, {
      user: serializeUser(user),
      onboardingCompleted: defaults.userPreferences.onboardingCompleted,
      theme: defaults.userPreferences.theme
    });
  })
);

export default router;
