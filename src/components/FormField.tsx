import { ReactNode } from 'react';
import { AlertCircle, AlertTriangle } from 'lucide-react';

interface FormFieldProps {
  label: string;
  htmlFor?: string;
  error?: string;
  warning?: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
}

export function FormField({
  label,
  htmlFor,
  error,
  warning,
  hint,
  required,
  children,
}: FormFieldProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-bakery-text">
        {label}
        {required && <span className="ml-0.5 text-status-low">*</span>}
      </label>
      {children}
      {hint && !error && <p className="text-xs text-bakery-muted">{hint}</p>}
      {warning && !error && (
        <p className="flex items-start gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-800 border border-amber-200">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{warning}</span>
        </p>
      )}
      {error && (
        <p role="alert" className="flex items-start gap-1.5 text-xs font-semibold text-status-low">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
