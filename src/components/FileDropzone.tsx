import { useRef } from 'react';
import { FileSpreadsheet, Upload } from 'lucide-react';
import { useI18n } from '../i18n';

interface FileDropzoneProps {
  onFileSelected: (file: File) => void;
  fileName?: string;
}

export function FileDropzone({ onFileSelected, fileName }: FileDropzoneProps) {
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement | null>(null);

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept=".csv,text/csv,*/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            onFileSelected(f);
            e.target.value = '';
          }
        }}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-golden/50 bg-cream/60 px-4 py-6 text-center transition-colors hover:border-golden hover:bg-cream"
      >
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cream-dark text-golden">
          {fileName ? <FileSpreadsheet className="h-6 w-6" /> : <Upload className="h-6 w-6" />}
        </span>
        <div className="text-sm font-bold text-bakery-text">
          {fileName || t('upload.dropzoneTitle')}
        </div>
        <div className="text-xs text-bakery-muted">{t('upload.dropzoneHint')}</div>
      </button>
    </div>
  );
}
