import { useState, useEffect, useCallback, useRef } from 'react';

/**
 * Custom hook to run asynchronous API calls and manage loading/error/data states.
 * @param {Function} apiCallFn - Async function returning a promise.
 * @param {boolean} [immediate=true] - Whether to execute the function on mount.
 */
export function useApi(apiCallFn, immediate = true) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState(null);
  const fnRef = useRef(apiCallFn);
  const hasRun = useRef(false);

  // Always keep the ref up to date with the latest function
  fnRef.current = apiCallFn;

  const execute = useCallback(async (...args) => {
    setLoading(true);
    setError(null);
    try {
      const result = await fnRef.current(...args);
      setData(result);
      return result;
    } catch (err) {
      setError(err.message || 'An error occurred');
      setData(null);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []); // stable — never changes

  useEffect(() => {
    if (immediate && !hasRun.current) {
      hasRun.current = true;
      execute().catch(() => {});
    }
  }, [execute, immediate]);

  return {
    data,
    loading,
    error,
    execute,
    setData
  };
}
export default useApi;
