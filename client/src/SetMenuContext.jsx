// The set menu on offer, loaded once for the whole app from GET /api/setMenus.
// The nav button ("Set menu – €12.90") and the set menu page both read it, so the price is never
// written in the code. The staff set-menu page calls reload() after a change.
import { createContext, useContext, useMemo } from 'react';
import { useFetch } from './hooks/useFetch.js';

const SetMenuContext = createContext(null);

export function SetMenuProvider({ children }) {
  const { data, loading, errors, reload } = useFetch('/setMenus');
  const value = useMemo(() => {
    const active = (data ?? []).filter(menu => menu.active);
    // The lunch menu first (the one the restaurant advertises), otherwise any active one.
    const setMenu = active.find(menu => menu.service === 'lunch') ?? active[0] ?? null;
    return { setMenu, loading, errors, reload };
  }, [data, loading, errors, reload]);
  return <SetMenuContext.Provider value={value}>{children}</SetMenuContext.Provider>;
}

// oxlint-disable-next-line react/only-export-components -- the hook belongs with its provider
export function useSetMenu() {
  return useContext(SetMenuContext);
}
