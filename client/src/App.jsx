// Which page each URL shows (React Router), and the footer shared by every page.
// Pages that need a login are wrapped in <RequireAuth>; staff pages also need the staff role.
import { Link, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth/AuthContext.jsx';
import Page from './components/Page.jsx';
import RequireAuth from './components/RequireAuth.jsx';
import { Login, Signup } from './pages/Account.jsx';
import Booking from './pages/Booking.jsx';
import Home from './pages/Home.jsx';
import Menu from './pages/Menu.jsx';
import MyBookings from './pages/MyBookings.jsx';
import SetMenu from './pages/SetMenu.jsx';
import SpiceGuide from './pages/SpiceGuide.jsx';
import {
  StaffCustomers, StaffDishes, StaffDrinks, StaffHome, StaffOrders, StaffReservations, StaffReviews, StaffSetMenus, StaffTables,
} from './pages/staff/StaffPages.jsx';

const staff = page => <RequireAuth role="staff">{page}</RequireAuth>;

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/menu" element={<Menu />} />
        <Route path="/set-menu" element={<SetMenu />} />
        <Route path="/spice-guide" element={<SpiceGuide />} />
        <Route path="/booking" element={<Booking />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/my-bookings" element={<RequireAuth><MyBookings /></RequireAuth>} />
        <Route path="/staff" element={staff(<StaffHome />)} />
        <Route path="/staff/dishes" element={staff(<StaffDishes />)} />
        <Route path="/staff/drinks" element={staff(<StaffDrinks />)} />
        <Route path="/staff/set-menus" element={staff(<StaffSetMenus />)} />
        <Route path="/staff/tables" element={staff(<StaffTables />)} />
        <Route path="/staff/customers" element={staff(<StaffCustomers />)} />
        <Route path="/staff/reservations" element={staff(<StaffReservations />)} />
        <Route path="/staff/orders" element={staff(<StaffOrders />)} />
        <Route path="/staff/reviews" element={staff(<StaffReviews />)} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Footer />
    </>
  );
}

function NotFound() {
  return (
    <Page title="Page not found">
      <section>
        <h2>We couldn't find that page</h2>
        <p>It may have moved when the website was rebuilt. <Link to="/">Go to the home page</Link> or <Link to="/menu">see the menu</Link>.</p>
      </section>
    </Page>
  );
}

function Footer() {
  const { user } = useAuth();
  return (
    <footer>
      <p>PAALHU — 🌶️ Authentic Indian cuisine 🌶️</p>
      <p>Bookings and orders: <Link to="/booking">book online</Link> · <a href="tel:+34627410935">+34 627 41 09 35</a> · <a href="mailto:owners@paalhu.es">owners@paalhu.es</a></p>
      <p>
        © 2026 PAALHU — Calle de Pirineos 55, 28039 Madrid.
        {user?.role === 'staff' && <> · <Link to="/staff">Staff area</Link></>}
      </p>
    </footer>
  );
}
