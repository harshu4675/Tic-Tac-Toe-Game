import { verifyAccessToken } from '../utils/tokens.js';
import { AppError } from '../utils/errors.js';
import { repos } from '../db/connection.js';

export async function requireAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
    }

    const payload = verifyAccessToken(token);
    const user = await repos.users.findById(payload.sub);
    if (!user) {
      return next(new AppError('Account no longer exists', 401, 'UNAUTHORIZED'));
    }

    req.user = {
      id: String(user._id),
      email: user.email,
      displayName: user.displayName
    };
    return next();
  } catch {
    return next(new AppError('Invalid or expired access token', 401, 'INVALID_TOKEN'));
  }
}
