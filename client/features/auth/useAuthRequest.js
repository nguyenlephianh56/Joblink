import { useRef, useState } from 'react';
import { requestApi } from '../../shared/api.js';

const errorKeys = {
  register: { 400: 'invalidRegistration', 409: 'duplicateUsername' },
  login: { 400: 'invalidSignIn', 401: 'invalidSignIn', 423: 'accountLocked' },
  face_login: { 400: 'faceSignInFailed', 401: 'faceSignInFailed', 423: 'accountLocked' },
  enroll_face: { 400: 'faceScanError', 409: 'faceEnrollConflict' },
};

export function useAuthRequest() {
  const sending = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function submit(action, data, onSuccess, onExpired) {
    if (sending.current) return;
    sending.current = true;
    setPending(true);
    setError('');
    try {
      await requestApi(action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
    } catch (requestError) {
      if (onExpired && requestError.status === 401) onExpired();
      else setError(errorKeys[action]?.[requestError.status] ?? 'accountRequestError');
      return;
    } finally {
      sending.current = false;
      setPending(false);
    }
    onSuccess();
  }

  return { pending, error, setError, submit };
}
