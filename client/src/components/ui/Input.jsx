// A labelled text field with an error message underneath.
// Set multiline to get a textarea instead.
export default function Input({
  label,
  name,
  error,
  hint,
  multiline = false,
  className = '',
  ...props
}) {
  const Field = multiline ? 'textarea' : 'input';
  const borderColor = error
    ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
    : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-200';

  return (
    <div className={className}>
      <label htmlFor={name} className="mb-1 block text-sm font-medium text-slate-700">
        {label}
      </label>
      <Field
        id={name}
        name={name}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${name}-error` : undefined}
        className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-4 ${borderColor}`}
        {...props}
      />
      {error ? (
        <p id={`${name}-error`} className="mt-1 text-sm text-rose-600">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>
      )}
    </div>
  );
}
