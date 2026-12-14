import { useCallback, useEffect, useState } from 'react';
import { getErrorMessage } from '../api/axios';

// Loads data when a page opens (and again when `deps` change).
// Returns { data, loading, error, reload }.
// Example: const { data, loading } = useApi(() => usersApi.myProfile(), []);
export default function useApi(request, deps) {
  const [state, setState] = useState({ data: null, loading: true, error: '' });
  const [version, setVersion] = useState(0); // bump to load again

  useEffect(() => {
    let ignore = false; // stops an old, slow response from overwriting a newer one
    request()
      .then((data) => !ignore && setState({ data, loading: false, error: '' }))
      .catch(
        (err) =>
          !ignore && setState((old) => ({ ...old, loading: false, error: getErrorMessage(err) })),
      );
    return () => {
      ignore = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);

  return { ...state, reload };
}
