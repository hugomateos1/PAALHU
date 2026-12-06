// Set menu page. The price, the service and the days come from GET /api/setMenus (the active menu,
// see SetMenuContext.jsx), so a price change by staff shows here and in the nav at once.
// What the menu includes is not stored in the API, so the courses are listed here.
import { Link } from 'react-router-dom';
import Page from '../components/Page.jsx';
import { ListStatus } from '../components/Status.jsx';
import { useSetMenu } from '../SetMenuContext.jsx';
import { euros, SPICE_LEVELS, spiceSymbols } from '../format.js';

// [name, spice level] — null for drinks and coffee, which have no spice symbol.
const COURSES = [
  ['Starter', [['Vegetable samosa', 1], ['Onion bhaji', 1], ['Chicken pakora', 1], ['Papadum', 0], ['Mulligatawny soup', 2]]],
  ['Main course', [['Chicken tikka masala', 2], ['Chicken korma', 1], ['Madras curry', 4], ['Vindaloo', 5], ['Dal tadka', 1]]],
  ['Dessert or coffee', [['Gulab jamun', 0], ['Mango kulfi', 0], ['Kheer', 0], ['Coffee', null], ['Masala chai', null]]],
  ['Drink', [['Water', null], ['Soft drink', null], ['Beer', null], ['Lassi', null]]],
];

function whenText(menu) {
  const days = menu.weekdaysOnly ? 'Monday to Friday' : 'every day';
  const service = menu.service === 'lunch' ? 'lunchtime' : 'dinner';
  return `Available ${days} during ${service}.`;
}

export default function SetMenu() {
  const { setMenu, loading, errors } = useSetMenu();

  if (!setMenu) {
    return (
      <Page title="Set menu">
        <ListStatus loading={loading} errors={errors} what="the set menu" empty={!loading}
                    emptyText="There is no set menu at the moment. Have a look at our full menu." />
        <p><Link to="/menu">See the menu</Link></p>
      </Page>
    );
  }

  return (
    <Page title={`Set menu — ${euros(setMenu.price)}`} docTitle="Set menu | PAALHU" lema={whenText(setMenu)}>
      <h2>The set menu includes:</h2>
      {COURSES.map(([course, items]) => (
        <div key={course}>
          <h3>{course}</h3>
          <ul className="dish-list">
            {items.map(([name, level]) => (
              <li key={name}>
                {name}
                {level !== null && (
                  <span className="spice" title={level === 0 ? SPICE_LEVELS[0].name : `Spice level ${level}`}>{spiceSymbols(level)}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
      <div className="menu-notes">
        <p><strong>Total price: {euros(setMenu.price)}</strong> (VAT included).</p>
        <p>🍃 not spicy · 🌶️ to 🌶️🌶️🌶️🌶️🌶️ how hot each dish comes (see our <Link to="/spice-guide">spice guide</Link>).</p>
      </div>
    </Page>
  );
}
