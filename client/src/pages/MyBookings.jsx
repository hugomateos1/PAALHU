// My bookings: a logged-in customer sees, changes and cancels their own bookings.
//   GET    /api/reservations       the API answers only this user's bookings (the owner comes from the token)
//   PATCH  /api/reservations/:id   change date, time, guests, notes, or { status: 'cancelled' }
//   DELETE /api/reservations/:id   remove it
// Only a booking that is still "confirmed" can be changed online (otherwise the API answers 409), so the
// buttons are only offered for those. Everything else is decided by the API again on every request.
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest, errorText } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import Field from '../components/Field.jsx';
import Page from '../components/Page.jsx';
import { FormMessage, ListStatus } from '../components/Status.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { checkForm, focusFirstError, useForm } from '../hooks/useForm.js';
import { today } from '../format.js';

const EDITABLE = ['date', 'time', 'guests', 'notes'];

export default function MyBookings() {
  const { user } = useAuth();
  const { data, loading, errors, reload } = useFetch('/reservations');
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState(null); // { kind, text } after cancel / delete / save

  // Staff get every booking from this endpoint; on this page they only see the ones made with their account.
  const bookings = (data ?? []).filter(booking => booking.userId === user.id);

  async function cancel(booking) {
    if (!window.confirm(`Cancel your booking #${booking.id} on ${booking.date} at ${booking.time}?`)) return;
    const result = await apiRequest('PATCH', `/reservations/${booking.id}`, { status: 'cancelled' });
    setMessage(result.ok
      ? { kind: 'ok', text: `Booking #${booking.id} is cancelled.` }
      : { kind: 'bad', text: errorText(result.errors) });
    setEditingId(null);
    reload();
  }

  async function remove(booking) {
    if (!window.confirm(`Delete your booking #${booking.id}? It will disappear from the list.`)) return;
    const result = await apiRequest('DELETE', `/reservations/${booking.id}`);
    setMessage(result.ok
      ? { kind: 'ok', text: `Booking #${booking.id} is deleted.` }
      : { kind: 'bad', text: errorText(result.errors) });
    setEditingId(null);
    reload();
  }

  function saved(booking) {
    setMessage({ kind: 'ok', text: `Booking #${booking.id} now: ${describe(booking)}.` });
    setEditingId(null);
    reload();
  }

  return (
    <Page title="My bookings">
      <section>
        <h2>Your bookings</h2>
        {message && <FormMessage kind={message.kind}>{message.text}</FormMessage>}
        <ListStatus loading={loading && data === null} errors={errors} empty={data !== null && bookings.length === 0}
                    what="your bookings" emptyText="You have no bookings yet." />
        {bookings.length > 0 && (
          <ul className="booking-list">
            {bookings.map(booking => (
              <li key={booking.id} className={`booking ${booking.status}`}>
                <p>
                  <strong>#{booking.id}</strong> · {describe(booking)} · <span className="booking-status">{booking.status}</span>
                </p>
                {booking.notes && <p className="note">“{booking.notes}”</p>}
                {booking.status === 'confirmed' ? (
                  editingId === booking.id ? (
                    <EditBooking booking={booking} onSaved={saved} onCancel={() => setEditingId(null)} />
                  ) : (
                    <div className="form-actions">
                      <button type="button" className="btn-small" onClick={() => { setMessage(null); setEditingId(booking.id); }}>Change</button>
                      <button type="button" className="btn-small secondary" onClick={() => cancel(booking)}>Cancel booking</button>
                      <button type="button" className="btn-small danger" onClick={() => remove(booking)}>Delete</button>
                    </div>
                  )
                ) : (
                  <p className="note">This booking can no longer be changed online. Please call the restaurant on <a href="tel:+34627410935">+34 627 41 09 35</a>.</p>
                )}
              </li>
            ))}
          </ul>
        )}
        <p><Link to="/booking">Book another table</Link></p>
      </section>
    </Page>
  );
}

function describe(booking) {
  const people = booking.guests === 1 ? '1 person' : `${booking.guests} people`;
  return `${booking.date} at ${booking.time}, ${people}`;
}

// The change form for one booking. Only the fields that really changed are sent (PATCH).
function EditBooking({ booking, onSaved, onCancel }) {
  const form = useForm({ date: booking.date, time: booking.time, guests: String(booking.guests), notes: booking.notes });
  const formRef = useRef(null);

  async function handleSubmit(event) {
    event.preventDefault();
    const problems = checkForm(formRef.current);
    if (problems.length > 0) {
      form.fail(problems);
      focusFirstError(formRef.current);
      return;
    }
    const next = { ...form.values, guests: Number(form.values.guests), notes: form.values.notes.trim() };
    const changes = Object.fromEntries(EDITABLE.filter(key => next[key] !== booking[key]).map(key => [key, next[key]]));
    if (Object.keys(changes).length === 0) {
      form.fail([{ field: null, message: 'Nothing has changed.' }]);
      return;
    }

    form.start();
    const result = await apiRequest('PATCH', `/reservations/${booking.id}`, changes);
    if (!result.ok) {
      form.fail(result.errors); // 400 under its field, or 409 if staff changed the booking meanwhile
      focusFirstError(formRef.current);
      return;
    }
    onSaved(result.data);
  }

  const general = form.generalErrors(EDITABLE);
  return (
    <form ref={formRef} className="item-form" noValidate onSubmit={handleSubmit}>
      <Field label="Day" type="date" required min={today()} message="Choose a day from today onwards."
             {...form.bind('date')} error={form.errorFor('date')} />
      <Field label="Time" type="time" required message="Time must be written as HH:MM (24 h)."
             {...form.bind('time')} error={form.errorFor('time')} />
      <Field label="Guests" type="number" required min={1} max={12} step={1} message="Guests must be a whole number from 1 to 12."
             {...form.bind('guests')} error={form.errorFor('guests')} />
      <Field label="Notes" hint="(optional)" type="textarea" maxLength={500} wide message="Notes must be text of at most 500 characters."
             {...form.bind('notes')} error={form.errorFor('notes')} />
      <div className="form-actions">
        <button type="submit" disabled={form.saving}>Save changes</button>
        <button type="button" className="secondary" onClick={onCancel}>Keep it as it was</button>
      </div>
      {general.length > 0 && <FormMessage kind="bad">{errorText(general)}</FormMessage>}
    </form>
  );
}
