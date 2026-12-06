// The frame of every page: the brown header (title, optional subtitle, account bar, navigation)
// and the <main> column. The footer is shared and drawn once in App.jsx.
//
//   <Page title="Menu">…</Page>
//   <Page title="Dishes" staff>…</Page>          staff navigation instead of the public one
//   <Page title="PAALHU" docTitle="…" lema="…" intro={<p>…</p>}>…</Page>
//
// React 19 moves <title> into the document's <head>, so each page sets its own tab title.
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { useSetMenu } from '../SetMenuContext.jsx';
import { euros, STAFF_PAGES } from '../format.js';

export default function Page({ title, docTitle, lema, intro, staff = false, children }) {
  return (
    <>
      <title>{docTitle ?? `${title} | PAALHU`}</title>
      <header>
        <h1>{title}</h1>
        {lema && <p className="lema"><em>{lema}</em></p>}
        {intro}
        <AccountBar />
        {staff ? <StaffNav /> : <MainNav />}
      </header>
      <main>{children}</main>
    </>
  );
}

// NavLink adds aria-current="page" to the link of the page you are on (styled in styles.css).
function MainNav() {
  const { user } = useAuth();
  const { setMenu } = useSetMenu();
  return (
    <nav aria-label="Main navigation">
      <ul>
        <li><NavLink to="/" end>Home</NavLink></li>
        <li><NavLink to="/set-menu">{setMenu ? `Set menu – ${euros(setMenu.price)}` : 'Set menu'}</NavLink></li>
        <li><NavLink to="/spice-guide">Spice guide 🔥</NavLink></li>
        <li><NavLink to="/menu">Menu</NavLink></li>
        <li><NavLink to="/booking">Book a table</NavLink></li>
        {/* Only what this user can use is offered. */}
        {user?.role === 'customer' && <li><NavLink to="/my-bookings">My bookings</NavLink></li>}
        {user?.role === 'staff' && <li><NavLink to="/staff">Staff area</NavLink></li>}
      </ul>
    </nav>
  );
}

function StaffNav() {
  return (
    <nav aria-label="Staff navigation">
      <ul>
        <li><NavLink to="/staff" end>Staff home</NavLink></li>
        {STAFF_PAGES.map(page => <li key={page.path}><NavLink to={page.path}>{page.label}</NavLink></li>)}
        <li><NavLink to="/" end>Back to the website</NavLink></li>
      </ul>
    </nav>
  );
}

function AccountBar() {
  const { user, checking, logout } = useAuth();
  const navigate = useNavigate();
  if (checking) return <p className="account-bar">Checking your session…</p>;
  if (!user) {
    return (
      <p className="account-bar">
        <Link to="/login">Log in</Link> · <Link to="/signup">Create an account</Link>
      </p>
    );
  }
  return (
    <p className="account-bar">
      Signed in as <strong>{user.name}</strong>{user.role === 'staff' && ' (staff)'} ·{' '}
      <button
        type="button"
        className="link-button"
        onClick={() => {
          logout();
          navigate('/');
        }}
      >
        Log out
      </button>
    </p>
  );
}
