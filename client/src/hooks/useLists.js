// useLists: the values every <select> may offer, from the API, never copied into the app.
//   categories  from GET /api/categories (the categories table, in menu order)
//   drinkTypes, services, reservationStatuses, orderTypes, orderStatuses  from GET /api/options
// While they load, each list is [] (the select only shows its "Choose…" option).
import { useFetch } from './useFetch.js';

export function useLists() {
  const options = useFetch('/options');
  const categories = useFetch('/categories');
  return {
    categories: (categories.data ?? []).map(category => category.name),
    ...(options.data ?? {}),
    errors: [...options.errors, ...categories.errors],
  };
}
