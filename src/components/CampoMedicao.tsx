interface CampoMedicaoProps {
  rotulo: string;
  valor: string;
  onChange: (v: string) => void;
  unidade?: string;
  placeholder?: string;
  inputMode?: 'decimal' | 'text';
  type?: string;
  required?: boolean;
  rightFeedback?: React.ReactNode;
}

export function CampoMedicao({
  rotulo,
  valor,
  onChange,
  unidade,
  placeholder,
  inputMode = 'decimal',
  type = 'text',
  required = false,
  rightFeedback,
}: CampoMedicaoProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs font-medium text-[var(--hc-text-muted)]">
          {rotulo}
        </label>
        {rightFeedback}
      </div>
      <div className="relative flex items-center">
        <input
          type={type}
          inputMode={type === 'text' ? inputMode : undefined}
          value={valor}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          required={required}
          className={`min-h-[46px] w-full rounded-xl border border-[var(--hc-border)] bg-white/80 px-3.5 py-2.5 text-sm text-[var(--hc-text)] placeholder:text-slate-400 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/35 dark:bg-[#0B1F2A]/80 dark:placeholder:text-slate-500 ${
            inputMode === 'decimal' ? 'font-mono-num' : ''
          } ${unidade ? 'pr-16' : ''}`}
        />
        {unidade && (
          <span className="pointer-events-none absolute right-3.5 font-mono-num text-xs font-medium text-[var(--hc-text-muted)]">
            {unidade}
          </span>
        )}
      </div>
    </div>
  );
}
