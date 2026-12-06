// Authentication and authorisation. A JWT in "Authorization: Bearer <token>" says who the user is.
//   requireAuth        no / malformed / expired / badly signed token, or a deleted account -> 401
//   optionalAuth       a valid token sets req.user; anything else is ignored (open routes)
//   requireRole(role)  logged in but not that role -> 403. Always AFTER requireAuth.
// On success req.user = { id, role }. The role comes from the database, not from the token,
// so a user whose role changed (or whose account was deleted) cannot keep using an old token.
import jwt from 'jsonwebtoken';
import { usersModel } from '../models/index.js';

const SECRET = process.env.JWT_SECRET;
// Without a secret anyone could forge tokens: refuse to start instead of running unprotected.
if (!SECRET) throw new Error('JWT_SECRET is missing. Copy .env.example to .env and set it.');

const TOKEN_LIFETIME = '8h';

// An Error that errorHandler turns into res.status(status).json({ error: message }).
export function httpError(status, message) {
  return Object.assign(new Error(message), { status });
}

// Payload { sub: user id, role }, signed with HS256, valid for 8 hours.
export function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, SECRET, { expiresIn: TOKEN_LIFETIME, algorithm: 'HS256' });
}

// The user behind the request's token, or null if there is no usable token.
// Never throws: the caller decides whether "no user" is a 401 or simply anonymous.
function userFromRequest(req) {
  const match = /^Bearer\s+(\S+)$/i.exec(req.get('Authorization') ?? ''); // the scheme name is case-insensitive
  if (!match) return null;
  let payload;
  try {
    // algorithms is fixed so a token cannot choose a weaker one (e.g. "none").
    payload = jwt.verify(match[1], SECRET, { algorithms: ['HS256'] });
  } catch {
    return null; // expired, badly signed or not a JWT at all
  }
  if (!Number.isInteger(payload.sub)) return null;
  const user = usersModel.findById(payload.sub); // deleted account -> null
  return user ? { id: user.id, role: user.role } : null;
}

export function requireAuth(req, res, next) {
  const user = userFromRequest(req);
  if (!user) return next(httpError(401, 'You must log in to do this.'));
  req.user = user;
  next();
}

export function optionalAuth(req, res, next) {
  const user = userFromRequest(req);
  if (user) req.user = user;
  next();
}

export function requireRole(role) {
  return (req, res, next) => {
    if (!req.user) return next(httpError(401, 'You must log in to do this.'));
    if (req.user.role !== role) return next(httpError(403, 'You do not have permission to do this.'));
    next();
  };
}

// The same pair for every staff-only route: "not logged in" -> 401, "not staff" -> 403.
export const staffOnly = [requireAuth, requireRole('staff')];
