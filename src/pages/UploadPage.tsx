import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  RefreshCw,
  Wifi,
  XCircle,
} from 'lucide-react';
import { useNStockStore } from '../store/useNStockStore';
import { useI18n } from '../i18n';
import { CsvParseResult, parseAndValidateSalesCsv } from '../lib/validation';
import { FileDropzone } from '../components/FileDropzone';

export function UploadPage() {
  const products = useNStockStore((s) => s.products);
  const todayISO = useNStockStore((s) => s.todayISO);
  const importSalesRows = useNStockStore((s) => s.importSalesRows);
  const syncFromPos = useNStockStore((s) => s.syncFromPos);
  const { t } = useI18n();

  const [fileName, setFileName] = useState<string | undefined>();
  const [parsed, setParsed] = useState<CsvParseResult | null>(null);
  const [importing, setImporting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [posFallbackAlert, setPosFallbackAlert] = useState(false);

  function triggerDownload(filename: string, content: string) {
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function downloadValidSample() {
    const csv = [
      'date,product,qty',
      `${todayISO},Pandesal,112`,
      `${todayISO},Ensaymada,42`,
      `${todayISO},Monay,46`,
      `${todayISO},Loaf Bread,18`,
      `${todayISO},Cheese Roll,34`,
    ].join('\n');
    triggerDownload('nstock-sales-valid.csv', csv);
  }

  function downloadBrokenSample() {
    const csv = [
      'date,product,qty',
      `${todayISO},Pandesal,105`,
      `${todayISO},Pandesal,105`,
      `2026-99-40,Ensaymada,30`,
      `${todayISO},Croissant,20`,
      `${todayISO},Monay,-12`,
      `${todayISO},Loaf Bread,abc`,
      `${todayISO},Cheese Roll,28`,
    ].join('\n');
    triggerDownload('nstock-sales-broken.csv', csv);
  }

  function handleFileSelected(file: File) {
    setFileName(file.name);
    setPosFallbackAlert(false);
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = parseAndValidateSalesCsv(file.name, file.size, text, products);
      setParsed(result);
    };
    reader.readAsText(file);
  }

  async function handleConfirmImport() {
    if (!parsed || parsed.validRows.length === 0) return;
    setImporting(true);
    const ok = await importSalesRows(
      parsed.validRows.map((r) => ({ date: r.date, productId: r.productId, qty: r.qty })),
      parsed.errorRows.length > 0,
      fileName || 'CSV Upload'
    );
    setImporting(false);
    if (ok) {
      setParsed(null);
      setFileName(undefined);
    }
  }

  async function handlePosSync() {
    setSyncing(true);
    setPosFallbackAlert(false);
    const res = await syncFromPos();
    setSyncing(false);
    if (!res.ok) {
      setPosFallbackAlert(true);
    }
  }

  return (
    <div className="space-y-4 p-4">
      <div>
        <h1 className="text-xl font-bold text-bakery-text">{t('upload.title')}</h1>
        <p className="text-xs text-bakery-muted">{t('upload.subtitle')}</p>
      </div>

      {/* POS Sync Card */}
      <div className="bakery-card space-y-3">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cream-dark text-golden">
            <Wifi className="h-5 w-5" />
          </span>
          <div className="flex-1">
            <h2 className="text-sm font-bold text-bakery-text">{t('upload.posSyncTitle')}</h2>
            <p className="text-xs text-bakery-muted">{t('upload.posSyncDesc')}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handlePosSync}
          disabled={syncing}
          className="btn-secondary w-full text-sm"
        >
          <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
          <span>{syncing ? t('upload.posSyncing') : t('upload.posSyncBtn')}</span>
        </button>

        {posFallbackAlert && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-900 border border-amber-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <span>{t('upload.posSyncFailed')}</span>
          </div>
        )}
      </div>

      {/* CSV Upload Card */}
      <div className="bakery-card space-y-3">
        <FileDropzone onFileSelected={handleFileSelected} fileName={fileName} />

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={downloadValidSample}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-bakery-border bg-cream px-3 py-1.5 text-xs font-semibold text-golden-dark hover:bg-cream-dark"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{t('upload.downloadSample')}</span>
          </button>
          <button
            type="button"
            onClick={downloadBrokenSample}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-status-low hover:bg-red-100"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{t('upload.downloadBroken')}</span>
          </button>
        </div>
      </div>

      {/* File-level error */}
      {parsed?.fileError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-status-low"
        >
          <XCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{t(parsed.fileError.errorKey, parsed.fileError.params)}</span>
        </div>
      )}

      {/* Preview & Row-level Validation */}
      {parsed && !parsed.fileError && (
        <div className="bakery-card space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-bakery-text">{t('upload.previewTitle')}</h2>
            <div className="flex gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-status-normal border border-green-200">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {t('upload.validRows', { count: parsed.validRows.length })}
              </span>
              {parsed.errorRows.length > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-status-low border border-red-200">
                  <AlertCircle className="h-3.5 w-3.5" />
                  {t('upload.errorRows', { count: parsed.errorRows.length })}
                </span>
              )}
            </div>
          </div>

          {/* Error table */}
          {parsed.errorRows.length > 0 && (
            <div className="overflow-hidden rounded-xl border border-red-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-red-50 text-status-low">
                  <tr>
                    <th className="px-2.5 py-2 font-bold">{t('upload.rowNum')}</th>
                    <th className="px-2.5 py-2 font-bold">{t('upload.errorCol')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-red-100 bg-white">
                  {parsed.errorRows.map((err) => (
                    <tr key={`${err.rowNumber}-${err.raw}`}>
                      <td className="px-2.5 py-2 font-bold text-status-low align-top">
                        #{err.rowNumber}
                      </td>
                      <td className="px-2.5 py-2">
                        <div className="font-semibold text-status-low">
                          {t(err.errorKey, err.params)}
                        </div>
                        <div className="mt-0.5 font-mono text-[11px] text-bakery-muted break-all">
                          {err.raw}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Valid preview table */}
          {parsed.validRows.length > 0 && (
            <div className="overflow-hidden rounded-xl border border-bakery-border">
              <table className="w-full text-left text-xs">
                <thead className="bg-cream text-bakery-muted">
                  <tr>
                    <th className="px-2.5 py-2 font-semibold">Date</th>
                    <th className="px-2.5 py-2 font-semibold">Product</th>
                    <th className="px-2.5 py-2 font-semibold text-right">Qty</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-bakery-border/60 bg-white">
                  {parsed.validRows.slice(0, 10).map((row) => (
                    <tr key={`${row.rowNumber}-${row.productId}`}>
                      <td className="px-2.5 py-2 font-medium">{row.date}</td>
                      <td className="px-2.5 py-2 font-semibold text-bakery-text">
                        {row.productName}
                      </td>
                      <td className="px-2.5 py-2 text-right font-bold">{row.qty}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Confirm / Cancel */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setParsed(null);
                setFileName(undefined);
              }}
              disabled={importing}
              className="btn-secondary flex-1 text-sm"
            >
              {t('app.cancel')}
            </button>
            {parsed.validRows.length > 0 && (
              <button
                type="button"
                onClick={handleConfirmImport}
                disabled={importing}
                className="btn-primary flex-1 text-sm"
              >
                {importing
                  ? t('app.saving')
                  : parsed.errorRows.length > 0
                    ? t('upload.importValidOnly', { count: parsed.validRows.length })
                    : t('upload.confirmImport', { count: parsed.validRows.length })}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
