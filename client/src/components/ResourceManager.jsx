// A staff page for one resource: a create/edit form + the list, with create (POST), edit (PUT) and
// delete (DELETE). Each page in pages/staff/ only describes its resource:
//
//   <ResourceManager
//     resource="drinks" singular="drink"                       -> /api/drinks
//     fields={[{ name: 'price', label: 'Price (€)', type: 'number', min: 0.5, max: 20, step: 0.01,
//                required: true, message: 'Price must be…' }, …]}
//     columns={[{ field: 'price', label: 'Price', format: euros }, …]}   render(item, { reload }) for a custom cell
//     check={body => [...]}                                     optional extra check, [{ field, message }]
//     onChanged={() => …}                                       optional, after every create/edit/delete
//   />
//
// Field types: text, email, tel, date, time, number, textarea, checkbox, select (options: [{ value, label }]).
// number fields and selects with numeric: true are sent as numbers; checkboxes as true/false.
import { useRef, useState } from 'react';
import { apiRequest, errorText } from '../api.js';
import { useFetch } from '../hooks/useFetch.js';
import { checkForm, focusFirstError, useForm } from '../hooks/useForm.js';
import DataTable from './DataTable.jsx';
import Field from './Field.jsx';
import { FormMessage, ListStatus } from './Status.jsx';

// The form keeps text (what inputs give) and booleans; the API wants numbers where they are numbers.
const emptyValues = fields => Object.fromEntries(fields.map(field => [
  field.name,
  field.type === 'checkbox' ? field.default === true : String(field.default ?? ''),
]));
const itemToValues = (fields, item) => Object.fromEntries(fields.map(field => [
  field.name,
  field.type === 'checkbox' ? item[field.name] === true : String(item[field.name] ?? ''),
]));
function valuesToBody(fields, values) {
  const body = {};
  for (const field of fields) {
    const value = values[field.name];
    if (field.type === 'checkbox') body[field.name] = value === true;
    else if (field.type === 'number' || field.numeric) body[field.name] = value === '' ? null : Number(value);
    else body[field.name] = value.trim();
  }
  return body;
}
const capitalise = text => text.charAt(0).toUpperCase() + text.slice(1);

export default function ResourceManager({ resource, singular, fields, columns, check = () => [], onChanged = () => {} }) {
  const list = useFetch(`/${resource}`);
  const form = useForm(emptyValues(fields));
  const formRef = useRef(null);
  // The message above the list after a delete: { kind: 'ok' | 'bad', text }.
  const [listMessage, setListMessage] = useState(null);
  const editing = form.editingId !== null;

  async function handleSubmit(event) {
    event.preventDefault();
    const body = valuesToBody(fields, form.values);

    // Client-side check first; the API checks again anyway.
    const problems = [...checkForm(formRef.current), ...check(body)];
    if (problems.length > 0) {
      form.fail(problems);
      focusFirstError(formRef.current);
      return;
    }

    form.start();
    const result = editing
      ? await apiRequest('PUT', `/${resource}/${form.editingId}`, body)
      : await apiRequest('POST', `/${resource}`, body);
    if (!result.ok) {
      form.fail(result.errors);
      focusFirstError(formRef.current);
      return;
    }
    form.succeed(`${capitalise(singular)} #${result.data.id} ${editing ? 'saved' : 'created'}.`);
    setListMessage(null);
    list.reload();
    onChanged();
  }

  function startEdit(item) {
    form.edit(itemToValues(fields, item), item.id);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function handleDelete(item) {
    if (!window.confirm(`Delete ${singular} #${item.id}? This cannot be undone.`)) return;
    const result = await apiRequest('DELETE', `/${resource}/${item.id}`);
    if (!result.ok) {
      setListMessage({ kind: 'bad', text: `Could not delete ${singular} #${item.id}: ${errorText(result.errors)}` });
      return;
    }
    if (form.editingId === item.id) form.reset();
    setListMessage({ kind: 'ok', text: `${capitalise(singular)} #${item.id} deleted.` });
    list.reload();
    onChanged();
  }

  const general = form.generalErrors(fields.map(field => field.name));
  const rows = list.data ?? [];

  return (
    <>
      <section>
        <h2>{editing ? `Edit ${singular} #${form.editingId}` : `New ${singular}`}</h2>
        <form ref={formRef} className="item-form" noValidate onSubmit={handleSubmit}>
          {fields.map(({ name, default: _default, numeric: _numeric, type, ...props }) => (
            <Field
              key={name}
              type={type}
              {...props}
              {...(type === 'checkbox' ? form.bindCheckbox(name) : form.bind(name))}
              error={form.errorFor(name)}
            />
          ))}
          <div className="form-actions">
            <button type="submit" disabled={form.saving}>
              {editing ? 'Save changes' : `Add ${singular}`}
            </button>
            {editing && (
              <button type="button" className="secondary" onClick={() => form.reset()}>Cancel editing</button>
            )}
          </div>
          {general.length > 0 && <FormMessage kind="bad">{errorText(general)}</FormMessage>}
          {form.message && <FormMessage kind="ok">{form.message}</FormMessage>}
        </form>
      </section>
      <section>
        <h2>All {resource === 'setMenus' ? 'set menus' : resource}</h2>
        {listMessage && <FormMessage kind={listMessage.kind}>{listMessage.text}</FormMessage>}
        <ListStatus
          loading={list.loading && list.data === null}
          errors={list.errors}
          empty={list.data?.length === 0}
          what={`the ${singular} list`}
          emptyText={`There are none yet. Add the first ${singular} with the form.`}
        />
        {rows.length > 0 && (
          <DataTable
            // A custom cell (e.g. the reservations' table <select>) gets reload() to refresh the list.
            columns={columns.map(column => (column.render
              ? { ...column, render: item => column.render(item, { reload: list.reload }) }
              : column))}
            rows={rows}
            actions={item => (
              <>
                <button type="button" className="btn-small" onClick={() => startEdit(item)}>Edit</button>
                <button type="button" className="btn-small danger" onClick={() => handleDelete(item)}>Delete</button>
              </>
            )}
          />
        )}
      </section>
    </>
  );
}
