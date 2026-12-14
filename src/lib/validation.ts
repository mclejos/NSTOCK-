import { Product, Sale } from '../types';
import { isValidISODate } from './date';

export function sanitizeText(value: string): string {
  return value.replace(/[<>]/g, '').trim();
}

export function validatePasswordStrength(password: string): boolean {
  if (password.length < 8) return false;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);
  return hasUpper && hasLower && hasDigit && hasSymbol;
}

export function validateNumberField(
  raw: string,
  options: {
    required?: boolean;
    min?: number;
    max?: number;
    allowZero?: boolean;
    integerOnly?: boolean;
  } = {}
): { errorKey?: string; params?: Record<string, number> } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return options.required ? { errorKey: 'errors.required' } : {};
  }
  const num = Number(trimmed);
  if (Number.isNaN(num) || !Number.isFinite(num)) {
    return { errorKey: 'errors.numeric' };
  }
  if (num < 0) {
    return { errorKey: 'errors.noNegative' };
  }
  if (options.allowZero === false && num <= 0) {
    return { errorKey: 'errors.positive' };
  }
  if (options.min !== undefined && num < options.min) {
    return { errorKey: 'errors.minVal', params: { min: options.min } };
  }
  if (options.max !== undefined && num > options.max) {
    return { errorKey: 'errors.maxVal', params: { max: options.max } };
  }
  if (options.integerOnly && !Number.isInteger(num)) {
    return { errorKey: 'errors.numeric' };
  }
  return {};
}

export function isEggDecimalWarning(ingredientUnit: string, value: number): boolean {
  return ingredientUnit.toLowerCase() === 'pcs' && !Number.isInteger(value);
}

export function calculateVariancePercent(oldVal: number, newVal: number): number {
  if (oldVal <= 0) return newVal > 0 ? 100 : 0;
  return Math.round((Math.abs(newVal - oldVal) / oldVal) * 100);
}

export interface CsvRowError {
  rowNumber: number;
  raw: string;
  errorKey: string;
  params?: Record<string, string | number>;
}

export interface CsvParseResult {
  fileError?: { errorKey: string; params?: Record<string, string> };
  validRows: Array<Sale & { productName: string; rowNumber: number }>;
  errorRows: CsvRowError[];
}

export function parseAndValidateSalesCsv(
  fileName: string,
  fileSize: number,
  text: string,
  products: Product[]
): CsvParseResult {
  if (!fileName.toLowerCase().endsWith('.csv')) {
    return { fileError: { errorKey: 'upload.errors.wrongType' }, validRows: [], errorRows: [] };
  }
  if (fileSize > 2 * 1024 * 1024) {
    return { fileError: { errorKey: 'upload.errors.tooLarge' }, validRows: [], errorRows: [] };
  }
  const cleanText = text.replace(/^\uFEFF/, '').trim();
  if (!cleanText) {
    return { fileError: { errorKey: 'upload.errors.emptyFile' }, validRows: [], errorRows: [] };
  }

  const lines = cleanText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    return { fileError: { errorKey: 'upload.errors.emptyFile' }, validRows: [], errorRows: [] };
  }

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
  const requiredCols = ['date', 'product', 'qty'];
  const missing = requiredCols.filter((c) => !headers.includes(c));
  if (missing.length > 0) {
    return {
      fileError: { errorKey: 'upload.errors.missingColumns', params: { cols: missing.join(', ') } },
      validRows: [],
      errorRows: [],
    };
  }

  const dateIdx = headers.indexOf('date');
  const prodIdx = headers.indexOf('product');
  const qtyIdx = headers.indexOf('qty');

  const productByName = new Map<string, Product>();
  for (const p of products) {
    productByName.set(p.name.toLowerCase(), p);
    productByName.set(p.id.toLowerCase(), p);
  }

  const validRows: Array<Sale & { productName: string; rowNumber: number }> = [];
  const errorRows: CsvRowError[] = [];
  const seenKeys = new Set<string>();

  for (let i = 1; i < lines.length; i++) {
    const rawLine = lines[i];
    const rowNumber = i + 1;
    const cols = rawLine.split(',').map((c) => c.trim());
    const dateVal = cols[dateIdx] || '';
    const prodVal = sanitizeText(cols[prodIdx] || '');
    const qtyStr = cols[qtyIdx] || '';

    if (!isValidISODate(dateVal)) {
      errorRows.push({ rowNumber, raw: rawLine, errorKey: 'upload.errors.badDate' });
      continue;
    }

    const matchedProduct = productByName.get(prodVal.toLowerCase());
    if (!matchedProduct) {
      errorRows.push({
        rowNumber,
        raw: rawLine,
        errorKey: 'upload.errors.unknownProduct',
        params: { name: prodVal || '(blank)' },
      });
      continue;
    }

    const qtyNum = Number(qtyStr);
    if (!qtyStr || Number.isNaN(qtyNum) || qtyNum < 0 || !Number.isInteger(qtyNum)) {
      errorRows.push({ rowNumber, raw: rawLine, errorKey: 'upload.errors.badQty' });
      continue;
    }

    const dupKey = `${dateVal}::${matchedProduct.id}`;
    if (seenKeys.has(dupKey)) {
      errorRows.push({
        rowNumber,
        raw: rawLine,
        errorKey: 'upload.errors.duplicateRow',
        params: { date: dateVal, product: matchedProduct.name },
      });
      continue;
    }

    seenKeys.add(dupKey);
    validRows.push({
      rowNumber,
      date: dateVal,
      productId: matchedProduct.id,
      productName: matchedProduct.name,
      qty: qtyNum,
    });
  }

  return { validRows, errorRows };
}
