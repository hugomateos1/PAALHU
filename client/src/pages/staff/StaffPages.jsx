// The staff pages: the staff home and one page per resource. Each resource page only describes its
// form fields and list columns; ResourceManager does the loading, saving and deleting.
// The field rules copy the API's validators (src/validators/), and each message is the API's own text,
// so the client-side check and the server say the same thing.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest, errorText } from '../../api.js';
import Page from '../../components/Page.jsx';
import ResourceManager from '../../components/ResourceManager.jsx';
import { FormMessage } from '../../components/Status.jsx';
import { useFetch } from '../../hooks/useFetch.js';
import { useLists } from '../../hooks/useLists.js';
import { useSetMenu } from '../../SetMenuContext.jsx';
import { asOptions, euros, PHONE_PATTERN, SPICE_LEVELS, spiceSymbols, STAFF_PAGES, yesNo } from '../../format.js';

// Shown when /api/options or /api/categories fails: the selects would be empty.
function ListsWarning({ errors }) {
  if (errors.length === 0) return null;
  return <FormMessage kind="bad">{`Some choices could not be loaded: ${errorText(errors)}`}</FormMessage>;
}

// Fields used by several resources.
const nameField = (min, max) => ({
  name: 'name', label: 'Name', required: true, minLength: min, maxLength: max, autoComplete: 'off',
  message: `Name is required and must have ${min} to ${max} characters.`,
});
const phoneField = {
  name: 'phone', label: 'Phone', type: 'tel', required: true, pattern: PHONE_PATTERN, message: 'Phone must have 9 digits.',
};
const selectField = (name, label, values, message, extra = {}) => ({
  name, label, type: 'select', required: true, placeholder: 'Choose…', options: asOptions(values), message, ...extra,
});

export function StaffHome() {
  return (
    <Page title="Staff area" staff intro={<p>Manage the restaurant's data. Every change is saved in the database at once.</p>}>
      <section>
        <h2>What do you want to manage?</h2>
        <ul className="staff-links">
          {STAFF_PAGES.map(page => (
            <li key={page.path}><Link to={page.path}>{page.label}</Link> — {page.about}</li>
          ))}
        </ul>
      </section>
    </Page>
  );
}

export function StaffDishes() {
  const lists = useLists();
  return (
    <Page title="Dishes" staff>
      <ListsWarning errors={lists.errors} />
      <ResourceManager
        resource="dishes"
        singular="dish"
        fields={[
          nameField(2, 60),
          selectField('category', 'Category', lists.categories, 'Choose a category.'),
          { name: 'price', label: 'Price (€)', type: 'number', required: true, min: 0.5, max: 50, step: 0.01,
            message: 'Price must be a number from 0.50 to 50.00.' },
          { name: 'spiceLevel', label: 'Spice level', type: 'select', numeric: true, required: true, placeholder: 'Choose…',
            options: SPICE_LEVELS.map(s => ({ value: String(s.level), label: `${s.level} — ${spiceSymbols(s.level)} ${s.name.toLowerCase()}` })),
            message: 'Spice level must be a whole number from 0 (not spicy) to 5 (very hot).' },
          { name: 'vegetarian', label: 'Vegetarian', type: 'checkbox' },
          { name: 'available', label: 'Available (served today)', type: 'checkbox', default: true },
        ]}
        columns={[
          { field: 'name', label: 'Name' },
          { field: 'category', label: 'Category' },
          { field: 'price', label: 'Price', format: euros },
          { field: 'spiceLevel', label: 'Spice', format: spiceSymbols },
          { field: 'vegetarian', label: 'Vegetarian', format: yesNo },
          { field: 'available', label: 'Available', format: yesNo },
        ]}
      />
    </Page>
  );
}

export function StaffDrinks() {
  const lists = useLists();
  return (
    <Page title="Drinks" staff>
      <ListsWarning errors={lists.errors} />
      <ResourceManager
        resource="drinks"
        singular="drink"
        fields={[
          nameField(2, 60),
          selectField('type', 'Type', lists.drinkTypes, 'Choose a type.'),
          { name: 'price', label: 'Price (€)', type: 'number', required: true, min: 0.5, max: 20, step: 0.01,
            message: 'Price must be a number from 0.50 to 20.00.' },
          { name: 'alcoholic', label: 'Alcoholic', type: 'checkbox' },
        ]}
        columns={[
          { field: 'name', label: 'Name' },
          { field: 'type', label: 'Type' },
          { field: 'price', label: 'Price', format: euros },
          { field: 'alcoholic', label: 'Alcoholic', format: yesNo },
        ]}
      />
    </Page>
  );
}

export function StaffSetMenus() {
  const lists = useLists();
  const { reload } = useSetMenu(); // the nav button and the set menu page show the new price at once
  return (
    <Page title="Set menus" staff>
      <ListsWarning errors={lists.errors} />
      <ResourceManager
        resource="setMenus"
        singular="set menu"
        onChanged={reload}
        fields={[
          nameField(2, 60),
          { name: 'price', label: 'Price (€)', type: 'number', required: true, min: 5, max: 60, step: 0.01,
            message: 'Price must be a number from 5.00 to 60.00.' },
          selectField('service', 'Service', lists.services, 'Choose lunch or dinner.'),
          { name: 'weekdaysOnly', label: 'Weekdays only (Monday to Friday)', type: 'checkbox' },
          { name: 'active', label: 'Active (offered now)', type: 'checkbox', default: true },
        ]}
        columns={[
          { field: 'name', label: 'Name' },
          { field: 'price', label: 'Price', format: euros },
          { field: 'service', label: 'Service' },
          { field: 'weekdaysOnly', label: 'Weekdays only', format: yesNo },
          { field: 'active', label: 'Active', format: yesNo },
        ]}
      />
    </Page>
  );
}

export function StaffTables() {
  return (
    <Page title="Tables" staff>
      <ResourceManager
        resource="tables"
        singular="table"
        fields={[
          { name: 'code', label: 'Code', required: true, pattern: '[Mm][1-9][0-9]*', placeholder: 'M7', autoComplete: 'off',
            message: 'Code must be M followed by a table number, e.g. M7.' },
          { name: 'seats', label: 'Seats', type: 'number', required: true, min: 1, max: 10, step: 1,
            message: 'Seats must be a whole number from 1 to 10.' },
          { name: 'joinable', label: 'Can be joined to another table', type: 'checkbox' },
          { name: 'active', label: 'Active (in use)', type: 'checkbox', default: true },
        ]}
        columns={[
          { field: 'code', label: 'Code' },
          { field: 'seats', label: 'Seats' },
          { field: 'joinable', label: 'Joinable', format: yesNo },
          { field: 'active', label: 'Active', format: yesNo },
        ]}
      />
    </Page>
  );
}

export function StaffCustomers() {
  return (
    <Page title="Customers" staff>
      <ResourceManager
        resource="customers"
        singular="customer"
        fields={[
          nameField(3, 50),
          { name: 'email', label: 'Email', type: 'email', required: true, maxLength: 100, autoComplete: 'off',
            message: 'Email must be a valid address (at most 100 characters).' },
          phoneField,
          { name: 'newsletter', label: 'Wants the newsletter', type: 'checkbox' },
        ]}
        columns={[
          { field: 'name', label: 'Name' },
          { field: 'email', label: 'Email' },
          { field: 'phone', label: 'Phone' },
          { field: 'newsletter', label: 'Newsletter', format: yesNo },
        ]}
      />
    </Page>
  );
}

export function StaffReservations() {
  const lists = useLists();
  const tables = useFetch('/tables');
  const [tableMessage, setTableMessage] = useState(null);

  // PUT replaces the booking's details; the table is assigned with PATCH { tableId } (staff only),
  // straight from the list, so seating a group is one click.
  // reload() comes from ResourceManager, so only the list is asked again (a form being edited stays).
  async function assignTable(reservation, value, reload) {
    const tableId = value === '' ? null : Number(value);
    const result = await apiRequest('PATCH', `/reservations/${reservation.id}`, { tableId });
    setTableMessage(result.ok
      ? { kind: 'ok', text: `Reservation #${reservation.id}: ${tableId === null ? 'no table' : `table ${tableCode(tableId)}`}.` }
      : { kind: 'bad', text: `Reservation #${reservation.id}: ${errorText(result.errors)}` });
    reload();
  }
  const tableCode = id => tables.data?.find(table => table.id === id)?.code ?? `#${id}`;

  return (
    <Page title="Reservations" staff>
      <ListsWarning errors={[...lists.errors, ...tables.errors]} />
      {tableMessage && <FormMessage kind={tableMessage.kind}>{tableMessage.text}</FormMessage>}
      <ResourceManager
        resource="reservations"
        singular="reservation"
        fields={[
          nameField(3, 50),
          phoneField,
          { name: 'date', label: 'Date', type: 'date', required: true, message: 'Date must be a real date written as YYYY-MM-DD.' },
          { name: 'time', label: 'Time', type: 'time', required: true, message: 'Time must be written as HH:MM (24 h).' },
          { name: 'guests', label: 'Guests', type: 'number', required: true, min: 1, max: 12, step: 1, default: 2,
            message: 'Guests must be a whole number from 1 to 12.' },
          selectField('status', 'Status', lists.reservationStatuses, 'Choose a status.', { default: 'confirmed' }),
          { name: 'notes', label: 'Notes', hint: '(optional)', type: 'textarea', maxLength: 500, wide: true,
            message: 'Notes must be text of at most 500 characters.' },
        ]}
        columns={[
          { field: 'name', label: 'Name' },
          { field: 'phone', label: 'Phone' },
          { field: 'date', label: 'Date' },
          { field: 'time', label: 'Time' },
          { field: 'guests', label: 'Guests' },
          { field: 'status', label: 'Status' },
          {
            label: 'Table',
            render: (item, { reload }) => (
              <select
                className="table-select"
                aria-label={`Table for reservation #${item.id}`}
                value={item.tableId ?? ''}
                onChange={event => assignTable(item, event.target.value, reload)}
              >
                <option value="">No table</option>
                {(tables.data ?? []).map(table => (
                  <option key={table.id} value={table.id}>{`${table.code} (${table.seats} seats)`}</option>
                ))}
              </select>
            ),
          },
          { field: 'userId', label: 'Account', format: value => (value === null ? '—' : `#${value}`) },
          { field: 'notes', label: 'Notes' },
        ]}
      />
    </Page>
  );
}

export function StaffOrders() {
  const lists = useLists();
  return (
    <Page title="Orders" staff>
      <ListsWarning errors={lists.errors} />
      <ResourceManager
        resource="orders"
        singular="order"
        fields={[
          nameField(3, 50),
          phoneField,
          selectField('type', 'Type', lists.orderTypes, 'Choose takeaway or delivery.'),
          { name: 'total', label: 'Total (€)', type: 'number', required: true, min: 0.5, max: 500, step: 0.01,
            message: 'Total must be a number from 0.50 to 500.00.' },
          selectField('status', 'Status', lists.orderStatuses, 'Choose a status.', { default: 'received' }),
          { name: 'address', label: 'Address', hint: '(only for delivery)', maxLength: 200, wide: true,
            message: 'A delivery order needs an address (at most 200 characters).' },
        ]}
        // The one rule HTML attributes cannot express: the address is required only for delivery.
        check={body => (body.type === 'delivery' && body.address === ''
          ? [{ field: 'address', message: 'A delivery order needs an address (at most 200 characters).' }]
          : [])}
        columns={[
          { field: 'name', label: 'Name' },
          { field: 'phone', label: 'Phone' },
          { field: 'type', label: 'Type' },
          { field: 'address', label: 'Address', format: (value, order) => (order.type === 'delivery' ? value : '—') },
          { field: 'total', label: 'Total', format: euros },
          { field: 'status', label: 'Status' },
        ]}
      />
    </Page>
  );
}

export function StaffReviews() {
  return (
    <Page title="Reviews" staff>
      <ResourceManager
        resource="reviews"
        singular="review"
        fields={[
          { name: 'author', label: 'Author', required: true, minLength: 2, maxLength: 50, autoComplete: 'off',
            message: 'Author is required and must have 2 to 50 characters.' },
          { name: 'rating', label: 'Rating (1 to 5)', type: 'number', required: true, min: 1, max: 5, step: 1, default: 5,
            message: 'Rating must be a whole number from 1 to 5.' },
          { name: 'published', label: 'Show it on the website', type: 'checkbox' },
          { name: 'comment', label: 'Comment', type: 'textarea', required: true, minLength: 5, maxLength: 500, wide: true,
            message: 'Comment is required and must have 5 to 500 characters.' },
        ]}
        columns={[
          { field: 'author', label: 'Author' },
          { field: 'rating', label: 'Rating', format: value => '★'.repeat(value) },
          { field: 'published', label: 'Published', format: yesNo },
          { field: 'comment', label: 'Comment' },
        ]}
      />
    </Page>
  );
}
