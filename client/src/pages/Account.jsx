// Login and sign-up pages: POST /api/auth/login and POST /api/auth/signup.
// Both answer { token, user }; AuthContext keeps the token in localStorage and the user in state.
// A sign-up always creates a customer account (the API ignores any role sent).
import { useRef } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { errorText } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import Field from '../components/Field.jsx';
import Page from '../components/Page.jsx';
import { FormMessage } from '../components/Status.jsx';
import { checkForm, focusFirstError, useForm } from '../hooks/useForm.js';

// Where to go after logging in: back to the page that asked for it, or a sensible start page.
const startPage = user => (user.role === 'staff' ? '/staff' : '/my-bookings');

export function Login() {
  const { user, login } = useAuth();
  const location = useLocation();
  const form = useForm({ email: '', password: '' });
  const formRef = useRef(null);

  // Already logged in (or just logged in): go back to the page that asked, or the start page.
  if (user) return <Navigate to={location.state?.from ?? startPage(user)} replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    const problems = checkForm(formRef.current);
    if (problems.length > 0) {
      form.fail(problems);
      focusFirstError(formRef.current);
      return;
    }
    form.start();
    const result = await login(form.values.email.trim(), form.values.password);
    if (!result.ok) {
      form.fail(result.errors); // 401: "Wrong email or password." (the same text for both, on purpose)
      focusFirstError(formRef.current);
    }
    // On success AuthContext now has the user, and the <Navigate> above takes over.
  }

  const general = form.generalErrors(['email', 'password']);
  return (
    <Page title="Log in">
      <section>
        <h2>Log in to your account</h2>
        {location.state?.from && <p className="note">Please log in to see that page.</p>}
        <form ref={formRef} className="item-form" noValidate onSubmit={handleSubmit}>
          <Field label="Email" type="email" required autoComplete="email" message="Email is required."
                 {...form.bind('email')} error={form.errorFor('email')} />
          <Field label="Password" type="password" required autoComplete="current-password" message="Password is required."
                 {...form.bind('password')} error={form.errorFor('password')} />
          <div className="form-actions">
            <button type="submit" disabled={form.saving}>{form.saving ? 'Logging in…' : 'Log in'}</button>
          </div>
          {general.length > 0 && <FormMessage kind="bad">{errorText(general)}</FormMessage>}
        </form>
        <p>No account yet? <Link to="/signup">Create one</Link>. You can also <Link to="/booking">book without an account</Link>.</p>
      </section>
    </Page>
  );
}

export function Signup() {
  const { user, signup } = useAuth();
  const form = useForm({ name: '', email: '', password: '' });
  const formRef = useRef(null);

  if (user) return <Navigate to={startPage(user)} replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    const problems = checkForm(formRef.current);
    if (problems.length > 0) {
      form.fail(problems);
      focusFirstError(formRef.current);
      return;
    }
    form.start();
    const { name, email, password } = form.values;
    const result = await signup({ name: name.trim(), email: email.trim(), password });
    if (!result.ok) {
      form.fail(result.errors); // 400 under each field, or 409 "An account with this email already exists."
      focusFirstError(formRef.current);
    }
    // On success the user is logged in, and the <Navigate> above opens "My bookings".
  }

  const general = form.generalErrors(['name', 'email', 'password']);
  return (
    <Page title="Create an account">
      <section>
        <h2>Create a customer account</h2>
        <p>With an account, your bookings appear in “My bookings”, where you can change or cancel them.</p>
        <form ref={formRef} className="item-form" noValidate onSubmit={handleSubmit}>
          <Field label="Name" required minLength={3} maxLength={50} autoComplete="name"
                 message="Name is required and must have 3 to 50 characters." {...form.bind('name')} error={form.errorFor('name')} />
          <Field label="Email" type="email" required maxLength={100} autoComplete="email"
                 message="Email is required, must look like name@example.com and have at most 100 characters."
                 {...form.bind('email')} error={form.errorFor('email')} />
          <Field label="Password" hint="(8 to 72 characters)" type="password" required minLength={8} maxLength={72} autoComplete="new-password"
                 message="Password is required and must have 8 to 72 characters." {...form.bind('password')} error={form.errorFor('password')} />
          <div className="form-actions">
            <button type="submit" disabled={form.saving}>{form.saving ? 'Creating your account…' : 'Create account'}</button>
          </div>
          {general.length > 0 && <FormMessage kind="bad">{errorText(general)}</FormMessage>}
        </form>
        <p>Already have an account? <Link to="/login">Log in</Link>.</p>
      </section>
    </Page>
  );
}
