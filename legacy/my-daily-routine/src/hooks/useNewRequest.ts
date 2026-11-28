import { useEffect, useRef } from 'react';

/** Opens a page's create form when navigated to with `#/section?new=1`. */
export function useNewRequest(onNew: () => void): void {
  const callback = useRef(onNew);
  callback.current = onNew;
  useEffect(() => {
    const check = () => {
      if (window.location.hash.includes('new=1')) callback.current();
    };
    check();
    window.addEventListener('hashchange', check);
    return () => window.removeEventListener('hashchange', check);
  }, []);
}
