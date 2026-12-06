// Auth controller: sign-up, login and "who am I". Passwords are hashed with bcrypt here,
// before the model, so the model only ever sees a hash. The hash is never sent or logged.
import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import { usersModel } from '../models/index.js';
import { validateSignup, validateLogin } from '../validators/authValidator.js';
import { isUniqueError, conflict } from '../db/errors.js';
import { signToken } from '../middleware/auth.js';

const BCRYPT_COST = 10;
const emailTaken = conflict('email', 'An account with this email already exists.');
const badLogin = { error: 'Wrong email or password.' };

// For an unknown email, login still runs one bcrypt.compare against this throwaway hash,
// so the answer takes as long as for a wrong password and the timing does not reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync(crypto.randomBytes(16).toString('hex'), BCRYPT_COST);

// POST /api/auth/signup -> 201 { token, user }, 400 with every error, 409 email taken
// Always creates a customer: role, id or passwordHash in the body are ignored by the validator.
export async function signup(req, res) {
  const result = validateSignup(req.body);
  if (!result.valid) return res.status(400).json({ errors: result.errors });

  const { name, email, password } = result.value;
  if (usersModel.findByEmail(email)) return res.status(409).json(emailTaken);

  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
  try {
    const user = usersModel.create({ name, email, passwordHash, role: 'customer' });
    res.status(201).json({ token: signToken(user), user });
  } catch (err) {
    // Two sign-ups with the same email at the same moment: the UNIQUE index stops the second one.
    if (isUniqueError(err)) return res.status(409).json(emailTaken);
    throw err;
  }
}

// POST /api/auth/login -> 200 { token, user }, 400, 401 (same message for unknown email and wrong password)
export async function login(req, res) {
  const result = validateLogin(req.body);
  if (!result.valid) return res.status(400).json({ errors: result.errors });

  const { email, password } = result.value;
  const found = usersModel.findByEmail(email);
  const ok = await bcrypt.compare(password, found ? found.passwordHash : DUMMY_HASH);
  if (!found || !ok) return res.status(401).json(badLogin);

  const user = { id: found.id, name: found.name, email: found.email, role: found.role }; // without the hash
  res.json({ token: signToken(user), user });
}

// GET /api/auth/me -> 200 user (requireAuth already checked that the account exists)
export function me(req, res) {
  res.json(usersModel.findById(req.user.id));
}
