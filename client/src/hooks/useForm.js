// useForm: the state of one form, kept with useReducer.
//
// A form has several pieces of state that always change together: the values, the errors under each
// field, whether it is saving, the message under it and (on staff pages) which item is being edited.
// With useState that is five setters that must be called in the right combination every time
// ("saved" = clear the values AND the errors AND stop saving AND show a message AND stop editing).
// With useReducer each of those moments is one named action, and the rules live in one function.
//
//   const form = useForm({ name: '', guests: '2' });
//   <input {...form.bind('name')} />           value + onChange for a text field or <select>
//   <input type="checkbox" {...form.bindCheckbox('newsletter')} />
//   form.start() · form.fail(errors) · form.succeed('Saved.') · form.edit(item, id) · form.reset()
//   form.errorFor('name') -> the text to show under that field
import { useReducer, useState } from 'react';

const freshState = values => ({ values, errors: [], saving: false, message: null, editingId: null });

function formReducer(state, action) {
  switch (action.type) {
    case 'change':
      // Typing in a field clears that field's error, but not the others.
      return {
        ...state,
        values: { ...state.values, [action.name]: action.value },
        errors: state.errors.filter(error => error.field !== action.name),
      };
    case 'edit': // staff "Edit": load an item into the form
      return { ...freshState(action.values), editingId: action.id };
    case 'reset': // "Cancel editing", or a new empty form
      return freshState(action.values);
    case 'start': // the request is on its way
      return { ...state, saving: true, errors: [], message: null };
    case 'fail': // client-side check or API answered with errors
      return { ...state, saving: false, errors: action.errors };
    case 'succeed': // saved: empty the form (or keep the values given) and say so
      return { ...freshState(action.values), message: action.message };
    default:
      throw new Error(`Unknown form action: ${action.type}`);
  }
}

export function useForm(initialValues) {
  // The starting values, kept from the first render: "reset" and "succeed" go back to them.
  const [initial] = useState(initialValues);
  const [state, dispatch] = useReducer(formReducer, initialValues, freshState);

  // Field names that have an error, for aria-invalid and for the general message.
  const errorFor = name => state.errors.filter(error => error.field === name).map(error => error.message).join(' ');

  return {
    values: state.values,
    errors: state.errors,
    saving: state.saving,
    message: state.message,
    editingId: state.editingId,
    setValue: (name, value) => dispatch({ type: 'change', name, value }),
    bind: name => ({
      name,
      value: state.values[name] ?? '',
      onChange: event => dispatch({ type: 'change', name, value: event.target.value }),
    }),
    bindCheckbox: name => ({
      name,
      checked: state.values[name] === true,
      onChange: event => dispatch({ type: 'change', name, value: event.target.checked }),
    }),
    errorFor,
    // Errors whose field is not one of `fieldNames` (e.g. "Cannot reach the server", a 403): shown under the form.
    generalErrors: fieldNames => state.errors.filter(error => !fieldNames.includes(error.field)),
    edit: (values, id) => dispatch({ type: 'edit', values, id }),
    reset: values => dispatch({ type: 'reset', values: { ...(values ?? initial) } }),
    start: () => dispatch({ type: 'start' }),
    fail: errors => dispatch({ type: 'fail', errors }),
    succeed: (message, values) => dispatch({ type: 'succeed', message, values: values ?? initial }),
  };
}

// The client-side check before sending. It uses the browser's own rules written on each input
// (required, min, max, minLength, pattern...) and the message in data-message, which is the same
// text the API sends. Returns [{ field, message }], the same shape as a 400 from the API.
export function checkForm(formElement) {
  const errors = [];
  for (const input of formElement.elements) {
    if (!input.name || input.checkValidity()) continue;
    errors.push({ field: input.name, message: input.dataset.message || input.validationMessage });
  }
  return errors;
}

// After errors are shown, move the focus to the first field with one, so keyboard users land on it.
export function focusFirstError(formElement) {
  requestAnimationFrame(() => formElement?.querySelector('[aria-invalid="true"]')?.focus());
}
