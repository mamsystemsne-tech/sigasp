import { sdlTokens } from './tokens';

function classNames(...values) {
  return values.filter(Boolean).join(' ');
}

export function Button({ variant = 'primary', className = '', children, ...props }) {
  const variants = {
    primary: 'bg-brand-600 text-white hover:bg-brand-700 shadow-card',
    secondary: 'bg-slate-100 text-slate-800 hover:bg-slate-200',
    outline: 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
    ghost: 'bg-transparent text-slate-700 hover:bg-slate-100'
  };

  return (
    <button
      type="button"
      className={classNames('inline-flex items-center justify-center rounded-full px-4 py-2.5 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-brand-200', variants[variant], className)}
      {...props}
    >
      {children}
    </button>
  );
}

export function Badge({ tone = 'info', children, className = '' }) {
  const tones = {
    success: 'bg-emerald-100 text-emerald-700',
    warning: 'bg-amber-100 text-amber-700',
    danger: 'bg-rose-100 text-rose-700',
    info: 'bg-sky-100 text-sky-700',
    neutral: 'bg-slate-100 text-slate-700'
  };

  return <span className={classNames('rounded-full px-3 py-1 text-xs font-semibold', tones[tone], className)}>{children}</span>;
}

export function Card({ className = '', children, ...props }) {
  return (
    <div className={classNames('rounded-[28px] border border-slate-200/70 bg-white/95 p-5 shadow-card backdrop-blur', className)} {...props}>
      {children}
    </div>
  );
}

export function Section({ title, description, actions, children, className = '' }) {
  return (
    <section className={classNames('space-y-4 rounded-[32px] border border-slate-200/70 bg-white/85 p-5 shadow-soft backdrop-blur sm:p-6', className)}>
      {(title || description || actions) && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            {title ? <h3 className={sdlTokens.typography.h2}>{title}</h3> : null}
            {description ? <p className={classNames(sdlTokens.typography.body, 'mt-2 max-w-2xl')}>{description}</p> : null}
          </div>
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
      )}
      {children}
    </section>
  );
}

export function MetricCard({ label, value, caption, tone = 'brand', icon }) {
  const tones = {
    brand: 'from-brand-500/10 to-sky-500/10 text-brand-700',
    success: 'from-emerald-500/10 to-emerald-400/10 text-emerald-700',
    warning: 'from-amber-500/10 to-orange-500/10 text-amber-700',
    danger: 'from-rose-500/10 to-rose-400/10 text-rose-700',
    info: 'from-sky-500/10 to-cyan-500/10 text-sky-700'
  };

  return (
    <Card className={classNames('bg-gradient-to-br', tones[tone])}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">{label}</p>
          <p className="mt-3 text-3xl font-semibold text-slate-900">{value}</p>
          {caption ? <p className="mt-2 text-sm text-slate-600">{caption}</p> : null}
        </div>
        {icon ? <div className="rounded-2xl bg-white/80 p-3 shadow-sm">{icon}</div> : null}
      </div>
    </Card>
  );
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[28px] border border-dashed border-slate-300 bg-slate-50/70 px-8 py-12 text-center">
      <p className="text-lg font-semibold text-slate-800">{title}</p>
      {description ? <p className="mt-2 max-w-md text-sm text-slate-600">{description}</p> : null}
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}

export function PageSurface({ children, className = '' }) {
  return <div className={classNames('space-y-6', className)}>{children}</div>;
}

export function InlineToolbar({ children, className = '' }) {
  return <div className={classNames('flex flex-wrap items-center gap-2', className)}>{children}</div>;
}

export function StatusPill({ label, tone = 'info', className = '' }) {
  const tones = {
    success: 'bg-emerald-100 text-emerald-700',
    warning: 'bg-amber-100 text-amber-700',
    danger: 'bg-rose-100 text-rose-700',
    info: 'bg-sky-100 text-sky-700',
    neutral: 'bg-slate-100 text-slate-700'
  };

  return <span className={classNames('inline-flex rounded-full px-3 py-1 text-xs font-semibold', tones[tone], className)}>{label}</span>;
}

export function InputField({ label, name, value, onChange, placeholder = '', help, error, type = 'text', className = '', ...props }) {
  return (
    <label className={classNames('grid gap-2 text-sm text-slate-700', className)}>
      {label ? <span className="font-semibold text-slate-900">{label}</span> : null}
      <input
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full rounded-[20px] border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
        {...props}
      />
      {help ? <span className="text-xs text-slate-500">{help}</span> : null}
      {error ? <span className="text-xs text-rose-600">{error}</span> : null}
    </label>
  );
}

export function SelectField({ label, name, value, onChange, options = [], placeholder = 'Choisir...', help, error, className = '', ...props }) {
  return (
    <label className={classNames('grid gap-2 text-sm text-slate-700', className)}>
      {label ? <span className="font-semibold text-slate-900">{label}</span> : null}
      <select
        name={name}
        value={value}
        onChange={onChange}
        className="w-full rounded-[20px] border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
        {...props}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {help ? <span className="text-xs text-slate-500">{help}</span> : null}
      {error ? <span className="text-xs text-rose-600">{error}</span> : null}
    </label>
  );
}

export function TextareaField({ label, name, value, onChange, placeholder = '', help, error, rows = 4, className = '', ...props }) {
  return (
    <label className={classNames('grid gap-2 text-sm text-slate-700', className)}>
      {label ? <span className="font-semibold text-slate-900">{label}</span> : null}
      <textarea
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        rows={rows}
        className="w-full rounded-[20px] border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
        {...props}
      />
      {help ? <span className="text-xs text-slate-500">{help}</span> : null}
      {error ? <span className="text-xs text-rose-600">{error}</span> : null}
    </label>
  );
}

export function Tabs({ tabs, activeKey, onChange, className = '' }) {
  return (
    <div className={classNames('flex flex-wrap gap-2 rounded-[24px] border border-slate-200 bg-white p-2 shadow-card', className)} role="tablist">
      {tabs.map((tab) => {
        const isActive = tab.key === activeKey;

        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={isActive}
            className={classNames(
              'rounded-2xl px-4 py-2.5 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-brand-200',
              isActive ? 'bg-brand-600 text-white shadow-card' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            )}
            onClick={() => onChange?.(tab.key)}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

export function Stepper({ steps, current = 0, className = '' }) {
  return (
    <ol className={classNames('grid gap-3 md:grid-cols-3 xl:grid-cols-6', className)}>
      {steps.map((step, index) => {
        const isDone = index < current;
        const isCurrent = index === current;

        return (
          <li
            key={step}
            className={classNames(
              'rounded-[24px] border p-4 shadow-card',
              isCurrent
                ? 'border-brand-300 bg-brand-50 text-brand-800'
                : isDone
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-white text-slate-600'
            )}
          >
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-sm font-bold shadow-sm">
                {index + 1}
              </span>
              <span className="text-sm font-semibold">{step}</span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function ModalFrame({ title, description, actions, children, className = '' }) {
  return (
    <div className={classNames('rounded-[28px] border border-slate-200 bg-white p-6 shadow-overlay', className)} role="dialog" aria-modal="true" aria-label={title}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          {title ? <h3 className="text-xl font-semibold text-slate-900">{title}</h3> : null}
          {description ? <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      <div className="mt-6">{children}</div>
    </div>
  );
}

export function EnrichedDataTable({ columns, rows = [], actions, emptyMessage = 'Aucune donnee disponible.', className = '' }) {
  return (
    <div className={classNames('overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-card', className)}>
      <div className="flex flex-col gap-3 border-b border-slate-200 bg-slate-50/80 px-5 py-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">DataTable</p>
          <p className="mt-1 text-sm text-slate-600">{rows.length} ligne(s)</p>
        </div>
        {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-white text-xs uppercase tracking-[0.16em] text-slate-500">
            <tr>
              {columns.map((column) => (
                <th key={column.key} className="px-5 py-4 font-semibold">
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length ? (
              rows.map((row, index) => (
                <tr key={row.id || index} className="hover:bg-slate-50">
                  {columns.map((column) => (
                    <td key={column.key} className="px-5 py-4 text-slate-700">
                      {column.render ? column.render(row[column.key], row) : row[column.key]}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td className="px-5 py-10 text-center text-slate-500" colSpan={columns.length}>
                  {emptyMessage}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
