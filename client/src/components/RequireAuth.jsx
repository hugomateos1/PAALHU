// Wraps a page that needs a login (and optionally a role).
//   not logged in      -> the login page, which comes back here afterwards
//   wrong role         -> a short "not allowed" page
// This only decides what the browser SHOWS. The API checks the token on every request anyway
// (401 / 403), so skipping this component in the browser would only show empty, failing pages.
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import Page from './Page.jsx';
import { Message } from './Status.jsx';

export default function RequireAuth({ role, children }) {
  const { user, checking } = useAuth();
  const location = useLocation();

  if (checking) {
    return <Page title="One moment"><Message kind="loading">Checking your session…</Message></Page>;
  }
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (role && user.role !== role) {
    return (
      <Page title="Not allowed">
        <section>
          <h2>This page is for staff only</h2>
          <p>You are signed in as {user.name}. <Link to="/">Back to the website</Link></p>
        </section>
      </Page>
    );
  }
  return children;
}
