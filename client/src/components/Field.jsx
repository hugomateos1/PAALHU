// One form field: label + input (or select, textarea, checkbox) + the error under it.
// The same markup and classes as the old forms, so styles.css keeps working:
//   <div class="field"> <label/> <input/> <span class="error"/> </div>
//
//   <Field label="Guests" type="number" min="1" max="12" message="Guests must be..." {...form.bind('guests')}
//          error={form.errorFor('guests')} />
//
// - message  -> data-message: the text shown when the browser's check fails (same text as the API's)
// - error    -> the text under the field (from the client-side check or the API's 400)
// - options  -> for type="select": [{ value, label }]; placeholder adds a first empty option
//               (on other fields, placeholder is the usual grey hint)
// Everything else (name, value, onChange, required, min, maxLength, pattern...) goes to the input.
import { useId } from 'react';

export default function Field({ label, hint, error, message, type = 'text', options, placeholder, wide, ...input }) {
  const id = useId();
  const errorId = `${id}-error`;
  const common = {
    id,
    'data-message': message,
    'aria-invalid': error ? 'true' : undefined,
    'aria-describedby': errorId,
    ...input,
  };

  let control;
  if (type === 'select') {
    control = (
      <select {...common}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {(options ?? []).map(option => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    );
  } else if (type === 'textarea') {
    control = <textarea rows={3} placeholder={placeholder} {...common} />;
  } else {
    control = <input type={type} placeholder={placeholder} {...common} />;
  }

  const labelElement = (
    <label htmlFor={id}>
      {label}
      {hint && <> <small>{hint}</small></>}
    </label>
  );

  const classes = ['field', type === 'checkbox' && 'check', wide && 'wide'].filter(Boolean).join(' ');
  return (
    <div className={classes}>
      {type === 'checkbox' ? <>{control}{labelElement}</> : <>{labelElement}{control}</>}
      <span className="error" id={errorId}>{error}</span>
    </div>
  );
}
