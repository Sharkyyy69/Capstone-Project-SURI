import { Icon } from '@iconify/react';

// Labelled input used by the auth forms, with an inline error (or hint) below it.
// `label` defaults to the placeholder text, so the field always has a visible name.
export default function FormField({ label, icon: _icon, error, hint, trailing, inputClassName = '', placeholder, ...inputProps }) {
  const id = `field-${inputProps.name}`;
  const messageId = `${inputProps.name}-message`;
  const message = error || hint;

  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-bold">
        {label || placeholder}
      </label>
      <div
        className={`flex items-center gap-2 rounded-lg border-2 bg-paper px-3 focus-within:border-ink ${
          error ? 'border-plum' : 'border-line'
        }`}
      >
        <input
          {...inputProps}
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={message ? messageId : undefined}
          className={`h-12 w-full border-0 bg-transparent text-ink outline-none ${inputClassName}`}
        />
        {trailing}
      </div>
      {message && (
        <p id={messageId} className={`mt-1 flex items-start gap-1.5 text-sm ${error ? 'font-semibold text-plum' : 'text-muted'}`}>
          {error && <Icon icon="lucide:circle-alert" className="mt-0.5 h-4 w-4 shrink-0" />}
          {message}
        </p>
      )}
    </div>
  );
}

export function PasswordToggle({ shown, onToggle }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="flex h-9 items-center gap-1 rounded-md px-2 text-sm font-semibold text-muted hover:text-ink"
      aria-label={shown ? 'Hide password' : 'Show password'}
    >
      <Icon icon={shown ? 'lucide:eye-off' : 'lucide:eye'} className="h-5 w-5" />
    </button>
  );
}
