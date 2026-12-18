import {
  BLUEPRINT_LIMITS,
  isRateAndDaysOnlyCategory,
  type ExpenseItem,
  type LoanType,
} from '../types/loan';

const MONTHS_TH_LONG = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
] as const;

const MONTHS_TH_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
] as const;

export function getTodayISO(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function getCurrentFiscalYearBE(): string {
  const today = new Date();
  const fiscalCE = today.getMonth() >= 9 ? today.getFullYear() + 1 : today.getFullYear();
  return String(fiscalCE + 543);
}

export function addDaysISO(isoDate: string, offsetDays: number): string {
  if (!BLUEPRINT_LIMITS.datePattern.test(isoDate)) return '';
  const parts = isoDate.split('-').map(Number);
  const dateObj = new Date(parts[0], parts[1] - 1, parts[2] + offsetDays);
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function calculateDueDate(
  loanType: LoanType,
  activityEndDate: string,
  disbursedOrNeededDate: string
): string {
  return loanType === 'official_travel'
    ? addDaysISO(activityEndDate, 15)
    : addDaysISO(disbursedOrNeededDate, 30);
}

export function getDaysRemaining(dueDateISO: string): number | null {
  if (!BLUEPRINT_LIMITS.datePattern.test(dueDateISO)) return null;
  const now = new Date();
  const startToday = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const [y, m, d] = dueDateISO.split('-').map(Number);
  const targetUtc = Date.UTC(y, m - 1, d);
  return Math.round((targetUtc - startToday) / 86400000);
}

export function formatThaiDate(dateISO: string, style: 'short' | 'full' = 'short'): string {
  if (!BLUEPRINT_LIMITS.datePattern.test(dateISO)) return '—';
  const [y, m, d] = dateISO.split('-').map(Number);
  if (m < 1 || m > 12) return dateISO;
  const monthLabel = style === 'full' ? MONTHS_TH_LONG[m - 1] : MONTHS_TH_SHORT[m - 1];
  return `${d} ${monthLabel} ${y + 543}`;
}

export function formatTimestampThai(ts?: { toDate?: () => Date } | null): string {
  if (!ts || typeof ts.toDate !== 'function') return 'กำลังบันทึก...';
  const dateObj = ts.toDate();
  const day = dateObj.getDate();
  const month = MONTHS_TH_SHORT[dateObj.getMonth()];
  const yearBE = dateObj.getFullYear() + 543;
  const hours = String(dateObj.getHours()).padStart(2, '0');
  const mins = String(dateObj.getMinutes()).padStart(2, '0');
  return `${day} ${month} ${yearBE} เวลา ${hours}:${mins} น.`;
}

export function formatCurrency(amount: number): string {
  const safeVal = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('th-TH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safeVal);
}

const DIGIT_WORDS = ['ศูนย์', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'] as const;
const PLACE_WORDS = ['', 'สิบ', 'ร้อย', 'พัน', 'หมื่น', 'แสน'] as const;

function spellSixDigitGroup(group: number): string {
  if (group <= 0) return '';
  const digits = String(group).split('').map(Number);
  const count = digits.length;
  const segments: string[] = [];

  for (let idx = 0; idx < count; idx += 1) {
    const val = digits[idx];
    const power = count - 1 - idx;
    if (val === 0) continue;

    if (power === 0 && val === 1 && count > 1) {
      segments.push('เอ็ด');
    } else if (power === 1 && val === 2) {
      segments.push('ยี่สิบ');
    } else if (power === 1 && val === 1) {
      segments.push('สิบ');
    } else {
      segments.push(`${DIGIT_WORDS[val]}${PLACE_WORDS[power]}`);
    }
  }
  return segments.join('');
}

function spellWholeBaht(n: number): string {
  if (n === 0) return '';
  const millions = Math.floor(n / 1_000_000);
  const remainder = n % 1_000_000;
  const millionText = millions > 0 ? `${spellWholeBaht(millions)}ล้าน` : '';
  return `${millionText}${spellSixDigitGroup(remainder)}`;
}

export function toThaiBahtText(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return 'ศูนย์บาทถ้วน';
  const totalSatang = Math.round(amount * 100);
  const baht = Math.floor(totalSatang / 100);
  const satang = totalSatang % 100;

  const bahtStr = baht > 0 ? `${spellWholeBaht(baht)}บาท` : '';
  const satangStr = satang > 0 ? `${spellSixDigitGroup(satang)}สตางค์` : 'ถ้วน';
  return `${bahtStr}${satangStr}`;
}

export function generateContractNo(existingCount: number): string {
  const fy = getCurrentFiscalYearBE();
  const nextNumber = String(existingCount + 1).padStart(3, '0');
  return `8500/${fy}-${nextNumber}`;
}

export function clampString(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

export function sanitizeExpenseItems(items: ExpenseItem[]): ExpenseItem[] {
  return items
    .slice(0, BLUEPRINT_LIMITS.maxItems)
    .map((row) => {
      const category = clampString(row.category || 'ค่าใช้จ่ายอื่น ๆ (ระบุเอง)', BLUEPRINT_LIMITS.categoryMax);
      const rateAndDaysOnly = isRateAndDaysOnlyCategory(category);
      const qty = rateAndDaysOnly
        ? 1
        : Math.min(Math.max(Number(row.quantity) || 1, 0.01), 10000);
      const price = Math.min(Math.max(Number(row.unitPrice) || 0, 0), BLUEPRINT_LIMITS.maxAmount);
      const days = Math.min(Math.max(Number(row.days) || 1, 0.01), 366);
      const lineTotal = Math.round(qty * price * days * 100) / 100;
      return {
        category,
        description: clampString(row.description || '', BLUEPRINT_LIMITS.itemDescriptionMax),
        quantity: qty,
        unit: clampString(row.unit || 'รายการ', BLUEPRINT_LIMITS.unitMax),
        unitPrice: price,
        days,
        amount: Math.min(lineTotal, BLUEPRINT_LIMITS.maxAmount),
      };
    })
    .filter((row) => row.description.length > 0 && row.quantity > 0);
}

function formatCompactNumber(val: number): string {
  const isWhole = Math.abs(val - Math.round(val)) < 0.005;
  return new Intl.NumberFormat('th-TH', {
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(val);
}

export function stripRedundantAllowanceRate(text: string): string {
  return text
    .replace(/\s*\(\s*(?:240|๒๔๐)(?:\.-)?\s*บาท\s*\)/g, '')
    .replace(/\s*(?:240|๒๔๐)(?:\.-)?\s*บาท(?=\s|$|\()/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Formats an expense line item for Form 8500 Box 3, showing:
 * - For venue decoration, venue rental, and fuel: "{description} {unitPrice} บาท × {days} วัน"
 * - For all other items: "{description} จำนวน {quantity} คน × {unitPrice} บาท × {days} วัน"
 * unless the description already contains an explicit multiplication formula.
 */
export function formatExpenseLineFor8500(
  item: Pick<ExpenseItem, 'description' | 'category' | 'quantity' | 'unitPrice' | 'days'>,
  useThaiDigits = true
): string {
  const rawDesc = (item.description || item.category || '').trim();
  if (!rawDesc) return '';

  const hasExplicitFormula = /[x×]\s*[0-9๐-๙]/i.test(rawDesc);
  if (hasExplicitFormula) {
    return toThaiDigits(rawDesc, useThaiDigits);
  }

  const cleanDesc = stripRedundantAllowanceRate(rawDesc);
  if (!(item.unitPrice > 0)) {
    return toThaiDigits(cleanDesc || rawDesc, useThaiDigits);
  }

  const rate = Number(item.unitPrice) || 0;
  const days = Number(item.days) > 0 ? Number(item.days) : 1;

  if (isRateAndDaysOnlyCategory(item.category)) {
    const breakdown = `${formatCompactNumber(rate)} บาท × ${formatCompactNumber(days)} วัน`;
    return toThaiDigits(`${cleanDesc || rawDesc} ${breakdown}`, useThaiDigits);
  }

  const qty = Number(item.quantity) > 0 ? Number(item.quantity) : 1;
  const breakdown = `จำนวน ${formatCompactNumber(qty)} คน × ${formatCompactNumber(rate)} บาท × ${formatCompactNumber(days)} วัน`;
  return toThaiDigits(`${cleanDesc || rawDesc} ${breakdown}`, useThaiDigits);
}

const THAI_NUMERALS = ['๐', '๑', '๒', '๓', '๔', '๕', '๖', '๗', '๘', '๙'] as const;

export function toThaiDigits(input: string | number, enabled = true): string {
  const str = String(input);
  if (!enabled) return str;
  return str.replace(/[0-9]/g, (d) => THAI_NUMERALS[Number(d)]);
}

/**
 * Formats Baht in traditional Thai government style:
 * Whole amounts -> "6,000.-" (or "๖,๐๐๐.-"), fractional -> "6,000.50" (or "๖,๐๐๐.๕๐")
 */
export function formatOfficialBaht(amount: number, useThaiDigits = true): string {
  const safeVal = Number.isFinite(amount) ? amount : 0;
  const isWhole = Math.abs(safeVal - Math.round(safeVal)) < 0.005;
  const formatted = isWhole
    ? `${new Intl.NumberFormat('th-TH', { maximumFractionDigits: 0 }).format(Math.round(safeVal))}.-`
    : new Intl.NumberFormat('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(safeVal);
  return toThaiDigits(formatted, useThaiDigits);
}

/**
 * Formats short due date like "๑๕/๐๔/๖๙" or dotted placeholder "....../....../๖๙"
 */
export function formatDueDateSlash(dateISO: string, fiscalYearBE: string, useThaiDigits = true): string {
  const shortYear = (fiscalYearBE || getCurrentFiscalYearBE()).slice(-2);
  if (!dateISO || !BLUEPRINT_LIMITS.datePattern.test(dateISO)) {
    return toThaiDigits(`....../....../${shortYear}`, useThaiDigits);
  }
  const [y, m, d] = dateISO.split('-').map(Number);
  const yy = String(y + 543).slice(-2);
  const dd = String(d).padStart(2, '0');
  const mm = String(m).padStart(2, '0');
  return toThaiDigits(`${dd}/${mm}/${yy}`, useThaiDigits);
}

/**
 * Formats official signature date like "๑๕ มี.ค. ๒๕๖๙" or "มี.ค. ๒๕๖๙"
 */
export function formatSignatureDate(
  dateISO: string,
  useThaiDigits = true,
  includeDay = true
): string {
  if (!dateISO || !BLUEPRINT_LIMITS.datePattern.test(dateISO)) {
    const now = new Date();
    const month = MONTHS_TH_SHORT[now.getMonth()];
    const yearBE = now.getFullYear() + 543;
    return toThaiDigits(`${month} ${yearBE}`, useThaiDigits);
  }
  const [y, m, d] = dateISO.split('-').map(Number);
  if (m < 1 || m > 12) return toThaiDigits(dateISO, useThaiDigits);
  const month = MONTHS_TH_SHORT[m - 1];
  const yearBE = y + 543;
  const text = includeDay ? `${d} ${month} ${yearBE}` : `${month} ${yearBE}`;
  return toThaiDigits(text, useThaiDigits);
}

const RANK_PREFIXES = [
  'พล.อ.อ.หญิง', 'พล.อ.ท.หญิง', 'พล.อ.ต.หญิง', 'พล.ร.อ.หญิง', 'พล.ร.ท.หญิง', 'พล.ร.ต.หญิง',
  'พล.ต.อ.หญิง', 'พล.ต.ท.หญิง', 'พล.ต.ต.หญิง', 'พล.อ.หญิง', 'พล.ท.หญิง', 'พล.ต.หญิง',
  'พล.อ.อ.', 'พล.อ.ท.', 'พล.อ.ต.', 'พล.ร.อ.', 'พล.ร.ท.', 'พล.ร.ต.',
  'พล.ต.อ.', 'พล.ต.ท.', 'พล.ต.ต.', 'พล.อ.', 'พล.ท.', 'พล.ต.',
  'พ.อ.(พ.)หญิง', 'พ.อ.(พ.)', 'พ.อ.หญิง', 'พ.ท.หญิง', 'พ.ต.หญิง',
  'พ.ต.อ.หญิง', 'พ.ต.ท.หญิง', 'พ.ต.ต.หญิง',
  'พ.ต.อ.', 'พ.ต.ท.', 'พ.ต.ต.', 'พ.อ.อ.', 'พ.อ.ท.', 'พ.อ.ต.',
  'พ.อ.', 'พ.ท.', 'พ.ต.', 'น.อ.หญิง', 'น.ท.หญิง', 'น.ต.หญิง', 'น.อ.', 'น.ท.', 'น.ต.',
  'ว่าที่ ร.อ.หญิง', 'ว่าที่ ร.ท.หญิง', 'ว่าที่ ร.ต.หญิง',
  'ว่าที่ ร.อ.', 'ว่าที่ ร.ท.', 'ว่าที่ ร.ต.',
  'ร.ต.อ.หญิง', 'ร.ต.ท.หญิง', 'ร.ต.ต.หญิง', 'ร.อ.หญิง', 'ร.ท.หญิง', 'ร.ต.หญิง',
  'ร.ต.อ.', 'ร.ต.ท.', 'ร.ต.ต.', 'ร.อ.', 'ร.ท.', 'ร.ต.',
  'จ.ส.อ.(พ.)หญิง', 'จ.ส.อ.(พ.)', 'จ.ส.อ.หญิง', 'จ.ส.ท.หญิง', 'จ.ส.ต.หญิง',
  'จ.ส.อ.', 'จ.ส.ท.', 'จ.ส.ต.', 'จ.อ.หญิง', 'จ.ท.หญิง', 'จ.ต.หญิง', 'จ.อ.', 'จ.ท.', 'จ.ต.',
  'ส.ต.อ.หญิง', 'ส.ต.ท.หญิง', 'ส.ต.ต.หญิง', 'ส.อ.หญิง', 'ส.ท.หญิง', 'ส.ต.หญิง',
  'ส.ต.อ.', 'ส.ต.ท.', 'ส.ต.ต.', 'ส.อ.', 'ส.ท.', 'ส.ต.',
  'ด.ต.หญิง', 'ด.ต.',
] as const;

/**
 * Splits military/police rank prefixes onto the signature line and places the bare name inside parentheses,
 * matching official Thai Form 8500 convention (e.g. "จ.ส.อ.กฤติภพ ปล้องอ้วน" -> rank: "จ.ส.อ.", name: "กฤติภพ ปล้องอ้วน").
 * For civilian titles (นาย/นาง/นางสาว/น.ส.), rank stays blank and full name appears in parentheses.
 */
export function splitThaiRankAndName(fullName: string): { rank: string; parenName: string } {
  const trimmed = fullName.trim();
  if (!trimmed) return { rank: '', parenName: '' };

  for (const prefix of RANK_PREFIXES) {
    if (trimmed.startsWith(prefix)) {
      const rest = trimmed.slice(prefix.length).trim();
      return { rank: prefix, parenName: rest || trimmed };
    }
  }
  return { rank: '', parenName: trimmed };
}
