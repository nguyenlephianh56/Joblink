const translatePrefix = /^@\s*(?:dịch|dich|translate|翻訳|번역)(?:\s*-\s*|\s+|$)/iu;
const cvPrefix = /^@\s*(?:phân\s+tích\s+cv|phan\s+tich\s+cv|analyze\s+cv|summarize\s+cv|cvの分析|cv\s+분석)(?=$|[\s:：.!?,—-])/iu;
const commonLanguage = /^(tiếng (?:việt|anh|nhật|hàn|trung|pháp|đức|tây ban nha|thái)|tieng (?:viet|anh|nhat|han|trung|phap|duc|tay ban nha|thai)|vietnamese|english|japanese|korean|chinese|french|german|spanish|thai|tiếng bồ đào nha|portuguese|vi|en|ja|ko|zh|fr|de|es|th|pt)(?:\s+|$)/iu;
const languageName = /^\p{L}[\p{L}\p{M}\p{N} .'-]{0,47}$/u;
const menuPrefixes = ['dịch', 'dich', 'translate', '翻訳', '번역', 'phân tích cv', 'phan tich cv', 'analyze cv', 'summarize cv', 'cvの分析', 'cv 분석'];

function parseTranslation(argument) {
  const separator = argument.search(/[:：]/u);
  if (separator >= 0) {
    const language = argument.slice(0, separator).trim();
    return { type: 'translate', language, message: argument.slice(separator + 1).trim(), validLanguage: languageName.test(language) };
  }
  const target = commonLanguage.exec(argument);
  if (!target) return { type: 'translate', language: '', message: '', validLanguage: false };
  return { type: 'translate', language: target[1], message: argument.slice(target[0].length).trim(), validLanguage: true };
}

export function readChatCommand(draft) {
  const message = draft.trim();
  if (cvPrefix.test(message)) return { type: 'cv' };
  const translate = translatePrefix.exec(message);
  if (translate) return parseTranslation(message.slice(translate[0].length));
  const name = message.slice(1).trim().toLowerCase().replace(/\s+/gu, ' ');
  if (message.startsWith('@') && menuPrefixes.some((prefix) => prefix.startsWith(name))) {
    return { type: 'options' };
  }
  return { type: 'text', message };
}
