import { useState, useEffect } from 'react';

export function useSessionState(key, defaultValue) {
  const [state, setState] = useState(() => {
    try {
      const saved = sessionStorage.getItem(key);
      if (saved !== null) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.warn(`Error reading sessionStorage for key "${key}":`, e);
    }
    return defaultValue;
  });

  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(state));
    } catch (e) {
      console.warn(`Error writing sessionStorage for key "${key}":`, e);
    }
  }, [key, state]);

  return [state, setState];
}

export default useSessionState;
