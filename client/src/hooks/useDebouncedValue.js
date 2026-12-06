// useDebouncedValue: gives back `value`, but only once it has stopped changing for `delay` ms.
// The menu's search box uses it, so typing "korma" sends one request instead of five.
import { useEffect, useState } from 'react';

export function useDebouncedValue(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer); // a new key press before the delay: start waiting again
  }, [value, delay]);
  return debounced;
}
