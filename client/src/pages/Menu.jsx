// Menu page: the dishes and drinks from the API, with filters.
//
// Every filter change asks the API again with a query string, so the filtering happens on the server:
//   GET /api/dishes?search=&category=&spiceLevel=&vegetarian=true&available=true
//   GET /api/drinks?search=
// The "Show" choices come from GET /api/categories, with the number of dishes of each from
// GET /api/dishes/stats. "Show spice level" is not a filter: it only hides the symbols with CSS.
import { Link } from 'react-router-dom';
import { useState } from 'react';
import Page from '../components/Page.jsx';
import { ListStatus } from '../components/Status.jsx';
import { useDebouncedValue } from '../hooks/useDebouncedValue.js';
import { useFetch } from '../hooks/useFetch.js';
import { categoryTitle, euros, SPICE_LEVELS, spiceSymbols } from '../format.js';

const NO_FILTERS = { search: '', show: '', spiceLevel: '', vegetarian: false };

// Turns { search: 'naan', spiceLevel: '' } into "?search=naan" (empty values are left out).
function queryString(params) {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== '') qs.set(key, value);
  }
  const text = qs.toString();
  return text ? `?${text}` : '';
}

export default function Menu() {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [showSpice, setShowSpice] = useState(true);
  const change = (name, value) => setFilters(current => ({ ...current, [name]: value }));

  // The search waits until typing stops for 300 ms, so there is not one request per key.
  const search = useDebouncedValue(filters.search.trim(), 300);
  const onlyDrinks = filters.show === 'drinks';
  // Drinks are shown with "Everything" or "Drinks", unless a dish-only filter is on.
  const wantDrinks = onlyDrinks || (filters.show === '' && filters.spiceLevel === '' && !filters.vegetarian);

  const dishPath = onlyDrinks ? null : `/dishes${queryString({
    search,
    category: filters.show,
    spiceLevel: filters.spiceLevel,
    vegetarian: filters.vegetarian ? 'true' : '',
    available: 'true', // dishes not served today are not on the menu
  })}`;
  const dishes = useFetch(dishPath);
  const drinks = useFetch(wantDrinks ? `/drinks${queryString({ search })}` : null);
  const categories = useFetch('/categories');
  const stats = useFetch('/dishes/stats');

  const dishList = onlyDrinks ? [] : dishes.data ?? [];
  const drinkList = wantDrinks ? drinks.data ?? [] : [];
  const errors = [...dishes.errors, ...drinks.errors];
  const loading = dishes.loading || drinks.loading;
  // Nothing to show yet: not "empty", still the first load.
  const firstLoad = categories.data === null || (dishPath !== null && dishes.data === null) || (wantDrinks && drinks.data === null);
  const categoryNames = (categories.data ?? []).map(category => category.name);

  return (
    <Page title="Menu">
      {/* Closed at first: only "▶ Filters" shows, on the right next to the first heading. */}
      <details className="filter-box">
        <summary>Filters</summary>
        <form className="menu-filters" role="search" noValidate autoComplete="off" onSubmit={event => event.preventDefault()}>
          <div className="field wide">
            <label htmlFor="f-search">Search</label>
            <input type="search" id="f-search" maxLength={60} placeholder="e.g. naan, korma, lassi"
                   value={filters.search} onChange={event => change('search', event.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="f-show">Show</label>
            <select id="f-show" value={filters.show} onChange={event => change('show', event.target.value)}>
              <option value="">Everything</option>
              {categoryNames.map(name => (
                <option key={name} value={name}>
                  {categoryTitle(name)}{stats.data ? ` (${stats.data.byCategory[name] ?? 0})` : ''}
                </option>
              ))}
              <option value="drinks">Drinks</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="f-spice">Spice level</label>
            {/* Spice level and "vegetarian only" don't apply to drinks. */}
            <select id="f-spice" value={filters.spiceLevel} disabled={onlyDrinks}
                    onChange={event => change('spiceLevel', event.target.value)}>
              <option value="">Any level</option>
              {SPICE_LEVELS.map(({ level, name }) => (
                <option key={level} value={String(level)}>{`${spiceSymbols(level)} ${name}`}</option>
              ))}
            </select>
          </div>
          <div className="field check">
            <input type="checkbox" id="f-veg" checked={filters.vegetarian} disabled={onlyDrinks}
                   onChange={event => change('vegetarian', event.target.checked)} />
            <label htmlFor="f-veg">Vegetarian only</label>
          </div>
          <div className="field check">
            <input type="checkbox" id="t-spice" checked={showSpice} onChange={event => setShowSpice(event.target.checked)} />
            <label htmlFor="t-spice">Show spice level</label>
          </div>
          <div className="form-actions">
            <button type="button" className="secondary" onClick={() => setFilters(NO_FILTERS)}>Clear filters</button>
          </div>
        </form>
      </details>

      {errors.length > 0 || categories.errors.length > 0 ? (
        <ListStatus errors={[...errors, ...categories.errors]} what="the menu" />
      ) : (
        <ListStatus
          loading={loading || firstLoad}
          empty={!firstLoad && dishList.length === 0 && drinkList.length === 0}
          emptyText="Nothing on the menu matches these filters. Try clearing some of them."
        />
      )}

      <div className={showSpice ? undefined : 'hide-spice'} id="menu-results">
        {errors.length === 0 && categoryNames.map(name => {
          const inSection = dishList.filter(dish => dish.category === name);
          if (inSection.length === 0) return null;
          return (
            <MenuSection key={name} title={categoryTitle(name)}>
              {inSection.map(dish => (
                <li key={dish.id}>
                  {`${dish.name} — ${euros(dish.price)} `}
                  <span className="spice" title={dish.spiceLevel === 0 ? SPICE_LEVELS[0].name : `Spice level ${dish.spiceLevel}: ${SPICE_LEVELS[dish.spiceLevel].name}`}>
                    {spiceSymbols(dish.spiceLevel)}
                  </span>
                </li>
              ))}
            </MenuSection>
          );
        })}
        {errors.length === 0 && drinkList.length > 0 && (
          <MenuSection title="Drinks">
            {drinkList.map(drink => <li key={drink.id}>{`${drink.name} — ${euros(drink.price)}`}</li>)}
          </MenuSection>
        )}
      </div>

      <div className="menu-notes">
        {stats.data && (
          <p>
            {`${stats.data.total} dishes, ${stats.data.vegetarian} of them vegetarian, ${stats.data.available} served today · average price ${euros(stats.data.averagePrice)}.`}
          </p>
        )}
        <p>All prices include VAT. Please tell our staff about any allergy or intolerance.</p>
        <p>🍃 not spicy · 🌶️ to 🌶️🌶️🌶️🌶️🌶️ how hot each dish comes (see our <Link to="/spice-guide">spice guide</Link>). Every dish can be prepared spicier.</p>
        <p>Takeaway or delivery: call <a href="tel:+34627410935">+34 627 41 09 35</a> or email <a href="mailto:owners@paalhu.es">owners@paalhu.es</a> · <Link to="/booking">Book a table</Link></p>
      </div>
    </Page>
  );
}

function MenuSection({ title, children }) {
  return (
    <>
      <h2>{title}</h2>
      <ul className="dish-list">{children}</ul>
    </>
  );
}
