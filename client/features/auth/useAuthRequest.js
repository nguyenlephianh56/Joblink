import { useRef, useState } from 'react';
import { postJson } from '../../shared/api.js';

const errorKeys = {
  register: { 400: 'invalidRegistration', 409: 'duplicateUsername' },
  login: { 400: 'invalidSignIn', 401: 'invalidSignIn', 423: 'accountLocked' },
  face_login: { 400: 'faceSignInFailed', 401: 'faceSignInFailed', 423: 'accountLocked' },
  enroll_face: { 400: 'faceScanError', 409: 'faceEnrollConflict' },
  update_profile: { 400: 'invalidProfile' },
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
      const result = await postJson(action, data);
      onSuccess(result);
    } catch (requestError) {
      if (onExpired && requestError.status === 401) onExpired();
      else setError(errorKeys[action]?.[requestError.status] ?? 'accountRequestError');
      return;
    } finally {
      sending.current = false;
      setPending(false);
    }
  }

  return { pending, error, setError, submit };
}
