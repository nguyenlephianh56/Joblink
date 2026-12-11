import { useEffect, useRef, useState } from 'react';
import { ApiError, postJson } from '../../shared/api.js';
import { languageNames } from '../../shared/i18n/messages.js';
import HomeIcon from '../jobs/HomeIcon.jsx';
import { readChatCommand } from './chatCommands.js';
import { isChatTextValid } from './chatCrypto.js';
import { useChat } from './ChatProvider.jsx';

const commandButton = 'min-h-10 cursor-pointer rounded-lg px-3 py-2 text-left text-sm font-medium text-brand-link hover:bg-brand-tint';

function CommandChoices({ type, copy, canAnalyze, language, onChoose }) {
  const names = new Intl.DisplayNames(language, { type: 'language' });
  return (
    <div role="group" aria-label={copy.commands} className="absolute right-3 bottom-full left-3 z-10 grid gap-1 rounded-xl border border-brand-line bg-brand-surface p-2 shadow-lg sm:right-auto sm:max-w-[calc(100%-2rem)]">
      {type === 'options' ? (
        <>
          <button type="button" className={commandButton} onClick={() => onChoose(`${copy.translateCommand}-`)}>{copy.translateMessage}</button>
          {canAnalyze && <button type="button" className={commandButton} onClick={() => onChoose(copy.cvCommand)}>{copy.analyzeCv}</button>}
        </>
      ) : (
        <>
          <p className="px-3 pt-1 text-xs text-brand-muted">{copy.chooseLanguage}</p>
          <div className="flex flex-wrap gap-1">
            {Object.keys(languageNames).map((code) => (
              <button type="button" key={code} className={commandButton} onClick={() => onChoose(`${copy.translateCommand}-${code}: `)}>{names.of(code)}</button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function sendErrorText(error, type) {
  if (error instanceof ApiError) {
    if (type === 'cv') return error.status === 404 ? 'cvUnavailable' : 'aiError';
    return error.status === 400 ? 'chooseLanguage' : 'aiError';
  }
  switch (error.message) {
    case 'invalid_message': return 'invalidMessage';
    case 'invalid_signature': return 'rejectedSignature';
    case 'peer_unavailable': return 'peerUnavailable';
    case 'invalid_translation': return 'invalidTranslation';
    case 'moderation_unavailable': return 'moderationUnavailable';
    default: return type === 'text' ? 'sendError' : 'aiError';
  }
}

export default function MessageComposer({ peerId, text, language }) {
  const { role, sendMessage, sendTyping, status, retry, refreshSession, updateCvSummary } = useChat();
  const [draft, setDraft] = useState('');
  const [error, setError] = useState(null);
  const [pending, setPending] = useState(null);
  const [showHints, setShowHints] = useState(true);
  const input = useRef(null);
  const timer = useRef(null);
  const lastSentTyping = useRef(0);
  const request = useRef(null);
  const translation = useRef(null);
  const command = readChatCommand(draft);
  const canAnalyze = role === 'recruiter';
  const showOptions = !pending && showHints && (command.type === 'options' || (command.type === 'translate' && !command.validLanguage));

  useEffect(() => () => {
    request.current?.abort();
    clearTimeout(timer.current);
    if (lastSentTyping.current) sendTyping(peerId, false);
  }, [peerId, sendTyping]);

  function stopTyping() {
    clearTimeout(timer.current);
    if (lastSentTyping.current) sendTyping(peerId, false);
    lastSentTyping.current = 0;
  }

  function updateDraft(value) {
    setDraft(value);
    setError(null);
    setShowHints(true);
    const next = readChatCommand(value);
    if (next.type !== 'text' || !next.message || status !== 'ready') return stopTyping();
    if (Date.now() - lastSentTyping.current >= 1000) {
      sendTyping(peerId, true);
      lastSentTyping.current = Date.now();
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(stopTyping, 1600);
  }

  async function outgoingText(signal) {
    if (command.type === 'text') return command.message;
    if (translation.current?.draft === draft) return translation.current.text;
    const result = await postJson('translate_draft', { language: command.language, text: command.message }, { signal });
    const message = result.translation?.trim() ?? '';
    if (!isChatTextValid(message)) throw new Error('invalid_translation');
    // Giữ bản dịch khi thử gửi lại cùng bản nháp chưa được xác nhận.
    translation.current = { draft, text: message };
    return message;
  }

  function validateCommand() {
    if (command.type === 'cv') return canAnalyze ? null : 'cvRestricted';
    if (command.type === 'options') return 'chooseCommand';
    if (command.type === 'translate' && !command.validLanguage) return 'chooseLanguage';
    if (command.type === 'translate' && !command.message) return 'enterTranslationText';
    return isChatTextValid(command.message) ? null : 'invalidMessage';
  }

  async function submit(event) {
    event.preventDefault();
    if (pending || !draft.trim() || (command.type !== 'cv' && status !== 'ready')) return;
    const issue = validateCommand();
    if (issue) return setError(issue);

    const controller = new AbortController();
    const { signal } = controller;
    request.current = controller;
    setPending(command.type);
    setError(null);
    stopTyping();
    let phase = command.type;
    try {
      if (command.type === 'cv') {
        const { summary } = await postJson('summarize_cv', { user_id: peerId }, { signal });
        if (!signal.aborted) updateCvSummary(peerId, summary);
      } else {
        const message = await outgoingText(signal);
        if (signal.aborted) return;
        phase = 'text';
        setPending('text');
        await sendMessage(peerId, message);
      }
      translation.current = null;
      if (!signal.aborted) setDraft((current) => current === draft ? '' : current);
    } catch (failure) {
      if (signal.aborted) return;
      if (failure instanceof ApiError && failure.status === 401) refreshSession();
      setError(sendErrorText(failure, phase));
    } finally {
      if (!signal.aborted) setPending(null);
      request.current = null;
    }
  }

  function handleKey(event) {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key === 'Escape' && showOptions) {
      event.stopPropagation();
      setShowHints(false);
    }
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      event.currentTarget.form.requestSubmit();
    }
  }

  const copy = text.chatPage;
  const buttonText = { text: copy.sending, translate: copy.translating, cv: copy.analyzingCv }[pending] ?? copy.send;
  return (
    <form onSubmit={submit} className="relative grid gap-2 border-t border-brand-line bg-brand-surface px-3 py-3 sm:px-4">
      {showOptions && <CommandChoices type={command.type} copy={copy} canAnalyze={canAnalyze} language={language} onChoose={(value) => {
        updateDraft(value);
        input.current.focus();
      }} />}
      {command.type === 'cv' && canAnalyze && !error && <p className="text-xs text-brand-muted">{copy.privateAnalysisHint}</p>}
      {error && <p role="alert" className="text-xs text-red-800">{copy[error]} {error === 'rejectedSignature' && <button type="button" onClick={() => { retry(); setError(null); }} className="cursor-pointer font-semibold underline">{text.retry}</button>}</p>}
      <div className="flex items-end gap-2">
        <textarea ref={input} rows={1} aria-label={copy.compose} placeholder={copy.compose} value={draft} onChange={(event) => updateDraft(event.target.value)} onBlur={stopTyping}
          onKeyDown={handleKey} className="min-h-11 min-w-0 flex-1 resize-none rounded-xl bg-brand-background px-3 py-3 text-sm placeholder:text-brand-muted" />
        <button type="submit" disabled={Boolean(pending) || !draft.trim() || (command.type !== 'cv' && status !== 'ready')} aria-busy={Boolean(pending)} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-brand-blue px-3 text-sm font-semibold text-brand-navy hover:bg-brand-blue-hover disabled:cursor-not-allowed disabled:opacity-60">
          <HomeIcon name="send" size={17} />{buttonText}
        </button>
      </div>
    </form>
  );
}
