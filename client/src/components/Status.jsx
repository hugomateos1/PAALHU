// The loading / error / empty message above a list, in one place for every page.
//
//   <ListStatus loading={loading} errors={errors} empty={data?.length === 0}
//               what="the dishes" emptyText="There are no dishes yet." />
//
// Errors win over loading, loading over empty. Nothing is shown when the list is ready and not empty.
import { errorText } from '../api.js';

export function ListStatus({ loading, errors = [], empty, what = 'the list', emptyText = 'Nothing here yet.' }) {
  if (errors.length > 0) return <Message kind="bad">{`Could not load ${what}: ${errorText(errors)}`}</Message>;
  if (loading) return <Message kind="loading">Loading…</Message>;
  if (empty) return <Message kind="empty">{emptyText}</Message>;
  return null;
}

// A status line: kind 'loading', 'empty', 'bad' or '' (plain).
export function Message({ kind = '', children }) {
  return (
    <p className={kind ? `status ${kind}` : 'status'} role="status" aria-live="polite">
      {children}
    </p>
  );
}

// The message under a form: kind 'ok' (green) or 'bad' (red). Empty text shows nothing.
export function FormMessage({ kind, children }) {
  return (
    <p className={kind ? `form-message ${kind}` : 'form-message'} role="status" aria-live="polite">
      {children}
    </p>
  );
}
