// Validators for sign-up and login. Same pattern as the other validators:
// they collect ALL the problems at once and return { valid, errors: [{ field, message }], value }.
// value holds only the allowed fields, so a role, id or passwordHash in the body never gets through.

const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/; // basic x@y.z

// email: required, trimmed and lower-cased, at most 100 characters, x@y.z
function readEmail(raw, errors) {
  const email = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  if (email.length === 0 || email.length > 100 || !EMAIL_SHAPE.test(email)) {
    errors.push({ field: 'email', message: 'Email is required, must look like name@example.com and have at most 100 characters.' });
  }
  return email;
}

// POST /api/auth/signup { name, email, password }
export function validateSignup(body) {
  const b = body ?? {};
  const errors = [];

  // name: text, 3 to 50 characters (same rule as the users table)
  if (typeof b.name !== 'string' || b.name.trim().length < 3 || b.name.trim().length > 50) {
    errors.push({ field: 'name', message: 'Name is required and must have 3 to 50 characters.' });
  }

  const email = readEmail(b.email, errors);

  // password: 8 to 72 characters. bcrypt only uses the first 72 BYTES, so the limit is checked
  // in bytes too (an accented letter takes 2). Not trimmed: spaces are part of the password.
  if (typeof b.password !== 'string' || b.password.length < 8 || Buffer.byteLength(b.password, 'utf8') > 72) {
    errors.push({ field: 'password', message: 'Password is required and must have 8 to 72 characters.' });
  }

  if (errors.length > 0) return { valid: false, errors, value: null };
  return { valid: true, errors: [], value: { name: b.name.trim(), email, password: b.password } };
}

// POST /api/auth/login { email, password }
// Only checks that both are there: a wrong one is a 401, decided by the controller.
export function validateLogin(body) {
  const b = body ?? {};
  const errors = [];

  const email = typeof b.email === 'string' ? b.email.trim().toLowerCase() : '';
  if (email.length === 0) errors.push({ field: 'email', message: 'Email is required.' });
  if (typeof b.password !== 'string' || b.password.length === 0) {
    errors.push({ field: 'password', message: 'Password is required.' });
  }

  if (errors.length > 0) return { valid: false, errors, value: null };
  return { valid: true, errors: [], value: { email, password: b.password } };
}
