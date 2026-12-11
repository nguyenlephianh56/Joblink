import { Button, Field, fieldStyle } from '../../shared/FormControls.jsx';
import { cvSections } from './cvDraft.js';

function CvField({ field, value, label, onChange }) {
  const { key, type, autoComplete, multiline, maxLength = 200 } = field;
  const props = { name: key, value: value ?? '', onChange: (event) => onChange(key, event.target.value) };
  if (multiline) {
    return (
      <label className="grid gap-1.5 text-sm font-medium">
        <span>{label}</span>
        <textarea rows={3} maxLength={4000} className={`${fieldStyle} py-2.5`} {...props} />
      </label>
    );
  }
  return <Field label={label} type={type ?? 'text'} autoComplete={autoComplete} maxLength={maxLength} {...props} />;
}

function CvEditorFields({ section, entries, copy, onChange, stepIndex, children }) {
  const { id, fields, repeatable } = section;

  function updateEntry(index, key, value) {
    onChange(entries.map((entry, row) => row === index ? { ...entry, [key]: value } : entry));
  }

  return (
    <div id="cv-editor-fields" className="grid gap-5 px-5 py-6 sm:px-8 sm:py-8 xl:px-12">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs text-brand-muted">{copy.step.replace('{step}', stepIndex + 1).replace('{total}', cvSections.length)}</p>
          <h2 className="mt-1 font-serif text-3xl font-semibold">{copy.sections[id]}</h2>
        </div>
        {repeatable && <Button secondary onClick={() => onChange([...entries, {}])}>+ {copy.addEntry}</Button>}
      </div>
      {children}
      {entries.map((entry, index) => (
        <fieldset key={index} className="grid min-w-0 gap-4">
          {entries.length > 1 && <legend className="mb-2 text-sm font-semibold text-brand-link">{copy.sections[id]} {index + 1}</legend>}
          {fields.map((field) => <CvField key={field.key} field={field} value={entry[field.key]} label={copy.fields[field.key]} onChange={(key, value) => updateEntry(index, key, value)} />)}
          {entries.length > 1 && (
            <button type="button" className="min-h-11 w-fit cursor-pointer rounded-md px-2 text-sm font-semibold text-rose-700 hover:bg-rose-50" onClick={() => onChange(entries.filter((_, row) => row !== index))}>{copy.removeEntry}</button>
          )}
        </fieldset>
      ))}
    </div>
  );
}

export default function CvEditor({ step, setStep, sections, copy, onChange, children }) {
  const stepIndex = cvSections.findIndex(({ id }) => id === step);
  return (
    <section className="cv-editor min-w-0 bg-brand-surface lg:border-r lg:border-brand-line">
      <div role="group" aria-label={copy.editor} className="flex gap-2 overflow-x-auto border-b border-brand-line px-3 pt-1 sm:px-6">
        {cvSections.map(({ id }) => (
          <button key={id} type="button" aria-pressed={step === id} aria-controls="cv-editor-fields" className="min-h-13 shrink-0 cursor-pointer border-b-2 border-transparent px-2 text-sm font-semibold text-brand-muted hover:text-brand-link focus-visible:outline-offset-[-4px] aria-pressed:border-brand-blue aria-pressed:text-brand-link" onClick={() => setStep(id)}>
            {copy.sections[id]}
          </button>
        ))}
      </div>
      <CvEditorFields key={step} section={cvSections[stepIndex]} entries={sections[step]} copy={copy} onChange={(entries) => onChange(step, entries)} stepIndex={stepIndex}>
        {children}
      </CvEditorFields>
    </section>
  );
}
