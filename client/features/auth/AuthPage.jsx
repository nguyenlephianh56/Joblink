import { useState } from 'react';
import { Button as AuthButton, Field, fieldStyle } from '../../shared/FormControls.jsx';
import { AuthNotice } from './AuthControls.jsx';
import BirthFields from './BirthFields.jsx';
import FaceCapture from './FaceCapture.jsx';
import { useAuthRequest } from './useAuthRequest.js';

function FormSwitch({ options, value, onChange, disabled, text }) {
  return (
    <div className="grid grid-cols-2 gap-1 rounded-xl bg-brand-tint p-1">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          disabled={disabled}
          onClick={() => onChange(option)}
          className="min-h-11 cursor-pointer rounded-lg px-2 text-sm font-semibold text-brand-link aria-pressed:bg-brand-surface aria-pressed:text-brand-ink aria-pressed:shadow-xs disabled:cursor-not-allowed"
        >
          {text[option]}
        </button>
      ))}
    </div>
  );
}

function RegisterForm({ language, text, request, onRegistered }) {
  const [birthDate, setBirthDate] = useState('');

  function register(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const username = values.username.trim();
    const fullName = values.full_name.trim();
    const phone = values.phone.trim().replace(/[ ().-]/g, '');
    if (!username || !fullName) return request.setError('invalidRegistration');
    if (!/^\+?[0-9]{8,15}$/.test(phone)) return request.setError('invalidPhone');
    if (new TextEncoder().encode(values.password).length > 72) return request.setError('invalidPassword');

    request.submit('register', { ...values, username, full_name: fullName, phone, lang: language }, () => onRegistered(username));
  }

  return (
    <form onSubmit={register} className="grid gap-4">
      <Field name="full_name" label={text.fullName} autoComplete="name" maxLength={100} required />
      <BirthFields birthDate={birthDate} onChange={setBirthDate} required text={text} language={language} />
      <Field name="username" label={text.username} autoComplete="username" maxLength={50} required />
      <Field name="email" label={text.email} type="email" autoComplete="email" maxLength={254} required />
      <Field name="phone" label={text.phone} type="tel" autoComplete="tel" maxLength={28} required />
      <Field name="password" label={text.password} type="password" autoComplete="new-password" minLength={6} maxLength={72} required />
      <label className="grid gap-1.5 text-sm font-medium">
        <span>{text.role}</span>
        <select name="role" className={fieldStyle} defaultValue="candidate">
          <option value="candidate">{text.candidate}</option>
          <option value="recruiter">{text.recruiter}</option>
        </select>
      </label>
      <AuthButton type="submit" disabled={request.pending}>{text.register}</AuthButton>
    </form>
  );
}

function LoginForm({ text, request, registeredUsername, onSignedIn }) {
  const [method, setMethod] = useState('password');
  const [username, setUsername] = useState(registeredUsername);

  function changeMethod(nextMethod) {
    if (nextMethod === method) return;
    setMethod(nextMethod);
    request.setError('');
  }

  function signIn(event) {
    event.preventDefault();
    if (method !== 'password') return;
    if (!username.trim()) return request.setError('invalidSignIn');
    const password = new FormData(event.currentTarget).get('password');
    request.submit('login', { username: username.trim(), password }, onSignedIn);
  }

  return (
    <form onSubmit={signIn} className="grid gap-4">
      <FormSwitch options={['password', 'faceLogin']} value={method} onChange={changeMethod} disabled={request.pending} text={text} />
      <Field name="username" label={text.username} autoComplete="username" maxLength={50} required value={username} disabled={request.pending} onChange={(event) => setUsername(event.target.value)} />
      {method === 'password' ? (
        <>
          <Field name="password" label={text.password} type="password" autoComplete="current-password" maxLength={72} required />
          <AuthButton type="submit" disabled={request.pending}>{text.login}</AuthButton>
        </>
      ) : (
        <>
          <p className="text-sm text-brand-muted">{text.faceLoginHint}</p>
          <FaceCapture
            key={username.trim()}
            guided
            text={text}
            startLabel={text.openCamera}
            onOpen={() => request.setError('')}
            disabled={request.pending || !username.trim()}
            onCapture={(face) => request.submit('face_login', { username: username.trim(), face }, onSignedIn)}
          />
        </>
      )}
    </form>
  );
}

export default function AuthPage({ language, text, onSignedIn }) {
  const [mode, setMode] = useState('login');
  const [registeredUsername, setRegisteredUsername] = useState('');
  const request = useAuthRequest();

  function changeMode(nextMode) {
    if (nextMode === mode) return;
    request.setError('');
    setRegisteredUsername('');
    setMode(nextMode);
  }

  function onRegistered(username) {
    setRegisteredUsername(username);
    setMode('login');
  }

  return (
    <section className="mx-auto grid w-full max-w-md gap-5 rounded-2xl border border-brand-line bg-brand-surface p-5 shadow-sm sm:p-8">
      <h1 className="text-center font-serif text-3xl font-bold">{text[mode]}</h1>
      <FormSwitch options={['login', 'register']} value={mode} onChange={changeMode} disabled={request.pending} text={text} />
      {registeredUsername && <p role="status" className="rounded-lg bg-brand-tint p-3 text-sm">{text.registered}</p>}
      {mode === 'register'
        ? <RegisterForm language={language} text={text} request={request} onRegistered={onRegistered} />
        : <LoginForm text={text} request={request} registeredUsername={registeredUsername} onSignedIn={onSignedIn} />}
      <AuthNotice error={request.error} pending={request.pending} text={text} />
    </section>
  );
}
