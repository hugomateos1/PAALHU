// useFetch: a custom hook that loads one GET endpoint and gives back everything a page needs to show it.
//
//   const { data, loading, errors, reload } = useFetch('/dishes?category=rice');
//
// - data     the JSON from the API (null until the first answer, or if it failed)
// - loading  true while a request for the current path is on its way
// - errors   [{ field, message }] if the last request failed, [] otherwise
// - reload() asks again (e.g. after a create, edit or delete)
// - path = null means "don't ask anything" (e.g. drinks while only dishes are shown)
//
// Before this hook, every page repeated the same loading / error / empty code and needed a request
// counter so a slow old answer could not overwrite a newer one. Here the effect's clean-up does that:
// when the path changes, the old request is marked "ignore" and its answer is thrown away.
import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api.js';

export function useFetch(path) {
  const [version, setVersion] = useState(0);
  // The answer is stored with the key it belongs to, so "loading" can be worked out instead of stored.
  const [answer, setAnswer] = useState({ key: null, data: null, errors: [] });
  const key = path === null ? null : `${path}#${version}`;

  useEffect(() => {
    if (key === null) return undefined;
    let ignore = false;
    apiRequest('GET', path).then(result => {
      if (!ignore) setAnswer({ key, data: result.ok ? result.data : null, errors: result.errors });
    });
    return () => {
      ignore = true; // the path changed or the page closed: this answer is no longer wanted
    };
  }, [key, path]);

  const reload = useCallback(() => setVersion(v => v + 1), []);

  if (key === null) return { data: null, loading: false, errors: [], reload };
  // While a new request is on its way, the previous data stays on screen (no flicker).
  return { data: answer.data, loading: answer.key !== key, errors: answer.key === key ? answer.errors : [], reload };
}
