import { useEffect, useState } from 'react';
import { messages } from './messages.js';

const storageKey = 'joblink.language';

function readLanguage() {
  try {
    const stored = window.localStorage.getItem(storageKey);
    return Object.hasOwn(messages, stored) ? stored : null;
  } catch {
    return null;
  }
}

export function useLanguage(accountLanguage) {
  const [selected, setSelected] = useState(readLanguage);
  const language = selected ?? (Object.hasOwn(messages, accountLanguage) ? accountLanguage : 'vi');

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  function changeLanguage(nextLanguage) {
    setSelected(nextLanguage);
    try {
      window.localStorage.setItem(storageKey, nextLanguage);
    } catch {
      // Giao diện vẫn dùng ngôn ngữ vừa chọn khi trình duyệt chặn lưu tùy chọn.
    }
  }

  return { language, text: messages[language], changeLanguage };
}
