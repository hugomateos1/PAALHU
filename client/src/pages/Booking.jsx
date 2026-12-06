// Booking page: anyone books a table with POST /api/reservations.
// Logged in, the API links the booking to the account (from the token), so it shows in "My bookings".
// A customer's booking always starts as "confirmed": the API sets it, whatever the body says.
import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest, errorText } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import Field from '../components/Field.jsx';
import Page from '../components/Page.jsx';
import { FormMessage } from '../components/Status.jsx';
import { checkForm, focusFirstError, useForm } from '../hooks/useForm.js';
import { PHONE_PATTERN, today } from '../format.js';

const FIELDS = ['name', 'phone', 'date', 'time', 'guests', 'notes'];

export default function Booking() {
  const { user } = useAuth();
  const form = useForm({ name: user?.name ?? '', phone: '', date: '', time: '', guests: '2', notes: '' });
  const formRef = useRef(null);

  async function handleSubmit(event) {
    event.preventDefault();
    const problems = checkForm(formRef.current);
    if (problems.length > 0) {
      form.fail(problems);
      focusFirstError(formRef.current);
      return;
    }

    form.start();
    const { values } = form;
    const result = await apiRequest('POST', '/reservations', {
      name: values.name.trim(),
      phone: values.phone.trim(),
      date: values.date,
      time: values.time,
      guests: Number(values.guests),
      notes: values.notes.trim(),
      status: 'confirmed', // ignored for customers (always confirmed); staff booking here want it too
    });
    if (!result.ok) {
      form.fail(result.errors);
      focusFirstError(formRef.current);
      return;
    }

    const booking = result.data;
    const people = booking.guests === 1 ? '1 person' : `${booking.guests} people`;
    form.succeed(
      `Thank you, ${booking.name}! Your table for ${people} on ${booking.date} at ${booking.time} is booked. Booking number: ${booking.id}.`,
      { name: user?.name ?? '', phone: '', date: '', time: '', guests: '2', notes: '' },
    );
  }

  const general = form.generalErrors(FIELDS);

  return (
    <Page title="Book a table">
      <section>
        <h2>Book online</h2>
        <p>Tell us your name, phone, the day, the time and how many you are. Groups of up to 12.</p>
        {user
          ? <p className="note">You are signed in as {user.name}: this booking will appear in <Link to="/my-bookings">My bookings</Link>, where you can change or cancel it.</p>
          : <p className="note"><Link to="/login">Log in</Link> or <Link to="/signup">create an account</Link> to change or cancel your booking online later. You can also book without one.</p>}
        <form ref={formRef} className="item-form" noValidate onSubmit={handleSubmit}>
          <Field label="Your name" required minLength={3} maxLength={50} autoComplete="name"
                 message="Name is required and must have 3 to 50 characters." {...form.bind('name')} error={form.errorFor('name')} />
          <Field label="Phone" type="tel" required autoComplete="tel" pattern={PHONE_PATTERN}
                 message="Phone must have 9 digits." {...form.bind('phone')} error={form.errorFor('phone')} />
          {/* No bookings in the past: the earliest day is today. Staff can still record any date. */}
          <Field label="Day" type="date" required min={today()}
                 message="Choose a day from today onwards." {...form.bind('date')} error={form.errorFor('date')} />
          <Field label="Time" type="time" required
                 message="Time must be written as HH:MM (24 h)." {...form.bind('time')} error={form.errorFor('time')} />
          <Field label="Guests" type="number" required min={1} max={12} step={1}
                 message="Guests must be a whole number from 1 to 12." {...form.bind('guests')} error={form.errorFor('guests')} />
          <Field label="Anything we should know?" hint="(optional: allergies, high chair…)" type="textarea" maxLength={500} wide
                 message="Notes must be text of at most 500 characters." {...form.bind('notes')} error={form.errorFor('notes')} />
          <div className="form-actions">
            <button type="submit" disabled={form.saving}>{form.saving ? 'Sending your booking…' : 'Book my table'}</button>
          </div>
          {general.length > 0 && <FormMessage kind="bad">{errorText(general)}</FormMessage>}
          {form.message && <FormMessage kind="ok">{form.message}</FormMessage>}
        </form>
      </section>
      <section>
        <h2>Other ways to book</h2>
        <p>You can also book by phone on <a href="tel:+34627410935">+34 627 41 09 35</a> or by email to <a href="mailto:owners@paalhu.es">owners@paalhu.es</a>.</p>
        <p>To check, change or cancel a booking made without an account, call or email us with your booking number and phone number.</p>
        <p>Groups of more than 12: please email <a href="mailto:owners@paalhu.es">owners@paalhu.es</a>.</p>
      </section>
    </Page>
  );
}
