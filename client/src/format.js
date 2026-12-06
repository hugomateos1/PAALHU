// Small display helpers and fixed texts shared by several pages.

export const euros = value => (typeof value === 'number' ? `€${value.toFixed(2)}` : '');
export const yesNo = value => (value ? 'Yes' : 'No');

// The spice guide's scale, used by the guide, the menu filter, the menu items and the dish form.
// It is a number range (spiceLevel 0 to 5 in the validator), not a list stored in the database.
export const SPICE_LEVELS = [
  { level: 0, name: 'Not spicy', expect: 'No chilli at all: rice, breads and desserts.' },
  { level: 1, name: 'Very mild', expect: 'Creamy and sweet. Perfect for children.' },
  { level: 2, name: 'Mild', expect: 'Full of spice aroma, almost no burn.' },
  { level: 3, name: 'Medium', expect: 'A warm, steady heat. Our most ordered level.' },
  { level: 4, name: 'Hot', expect: 'Real chilli heat. Bring a mango lassi.' },
  { level: 5, name: 'Very hot', expect: 'For chilli lovers only.' },
];
// 🍃 for 0, otherwise one 🌶️ per level.
export const spiceSymbols = level => (level === 0 ? '🍃' : '🌶️'.repeat(level));

// How each dish category is titled on the menu. The categories themselves (and their order) come
// from GET /api/categories; a category without a title here is shown with its name capitalised.
const CATEGORY_TITLES = {
  starters: 'Starters',
  curries: 'Curries and main dishes',
  vegetarian: 'Vegetarian and vegan dishes',
  rice: 'Rice',
  breads: 'Breads',
  desserts: 'Desserts',
};
export const categoryTitle = name => CATEGORY_TITLES[name] ?? name.charAt(0).toUpperCase() + name.slice(1);

// A list of values from the API ['lunch', 'dinner'] as <select> options.
export const asOptions = values => (values ?? []).map(value => ({ value, label: value }));

// Today as YYYY-MM-DD in local time (not UTC), the earliest day a customer can book.
export function today() {
  const now = new Date();
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
}

export const PHONE_PATTERN = String.raw`(\+34|0034)?[\s.\-\(\)]*(\d[\s.\-\(\)]*){9}`;

// The staff pages, for the staff navigation and the staff home.
export const STAFF_PAGES = [
  { path: '/staff/dishes', label: 'Dishes', about: 'the menu: category, price, spice level, vegetarian, available today.' },
  { path: '/staff/reservations', label: 'Reservations', about: 'table bookings: date, time, guests, status and table.' },
  { path: '/staff/orders', label: 'Orders', about: 'takeaway and delivery orders and their status.' },
  { path: '/staff/set-menus', label: 'Set menus', about: 'price, lunch or dinner, weekdays only, active.' },
  { path: '/staff/drinks', label: 'Drinks', about: 'the drinks on the menu and their prices.' },
  { path: '/staff/tables', label: 'Tables', about: 'the dining room: code, seats, joinable, in use.' },
  { path: '/staff/customers', label: 'Customers', about: 'contact details and newsletter.' },
  { path: '/staff/reviews', label: 'Reviews', about: 'what guests say, and which reviews the website shows.' },
];
