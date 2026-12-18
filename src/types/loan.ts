import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'borrower' | 'finance' | 'approver' | 'admin';

export type LoanType = 'official_travel' | 'other_official';

export type FundingSource = 'budget' | 'non_budget' | 'revolving_fund';

export type LoanStatus =
  | 'draft'
  | 'submitted'
  | 'finance_verified'
  | 'approved'
  | 'disbursed'
  | 'settlement_submitted'
  | 'settled'
  | 'returned'
  | 'rejected';

export type AuditAction =
  | 'created'
  | 'submitted'
  | 'finance_verified'
  | 'approved'
  | 'disbursed'
  | 'settlement_submitted'
  | 'settled'
  | 'returned'
  | 'rejected'
  | 'updated';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  position: string;
  department: string;
  phone: string;
  role: UserRole;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ExpenseItem {
  category: string;
  description: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  days?: number;
  people?: number;
  amount: number;
}

export interface LoanContract8500 {
  id: string;
  contractNo: string;
  fiscalYear: string;
  ownerId: string;
  borrowerName: string;
  borrowerPosition: string;
  borrowerDepartment: string;
  agencyHeadTitle: string;
  loanType: LoanType;
  fundingSource: FundingSource;
  referenceDocNo: string;
  purpose: string;
  activityStartDate: string;
  activityEndDate: string;
  neededDate: string;
  dueDate: string;
  items: ExpenseItem[];
  totalAmount: number;
  status: LoanStatus;
  statusRemark: string;
  financeReviewerName: string;
  financeReviewerPosition?: string;
  financeVerifiedDate: string;
  approverName: string;
  approverPosition1?: string;
  approverPosition2?: string;
  approvedDate: string;
  disbursedDate: string;
  disbursementRefNo: string;
  settlementReceiptAmount: number;
  settlementCashReturn: number;
  settlementRefNo: string;
  settlementNote: string;
  settledDate: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ApprovalAuditEvent {
  id: string;
  loanId: string;
  actorUid: string;
  actorName: string;
  actorRole: UserRole;
  action: AuditAction;
  fromStatus: string;
  toStatus: string;
  remark: string;
  createdAt?: Timestamp | null;
}

// Validation bounds synced verbatim with firebase-blueprint.json
export const BLUEPRINT_LIMITS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  fiscalYearPattern: /^[0-9]{4}$/,
  datePattern: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  contractNoMax: 40,
  displayNameMax: 120,
  emailMax: 200,
  positionMax: 120,
  departmentMax: 160,
  phoneMax: 30,
  agencyHeadTitleMax: 160,
  referenceDocNoMax: 100,
  purposeMax: 500,
  remarkMax: 500,
  refNoMax: 80,
  categoryMax: 80,
  itemDescriptionMax: 200,
  unitMax: 40,
  maxItems: 20,
  maxAmount: 10000000,
} as const;

export const ROLE_LABELS: Record<UserRole, string> = {
  borrower: 'ผู้ยืม / ข้าราชการ',
  finance: 'เจ้าหน้าที่การเงิน',
  approver: 'ผู้มีอำนาจอนุมัติ',
  admin: 'ผู้ดูแลระบบ',
};

export const LOAN_TYPE_LABELS: Record<LoanType, string> = {
  official_travel: 'เดินทางไปราชการ (ส่งใช้ภายใน 15 วัน)',
  other_official: 'ปฏิบัติราชการอื่น / จัดอบรม (ส่งใช้ภายใน 30 วัน)',
};

export const LOAN_TYPE_SHORT: Record<LoanType, string> = {
  official_travel: 'เดินทางไปราชการ',
  other_official: 'ปฏิบัติราชการอื่น',
};

export const FUNDING_SOURCE_LABELS: Record<FundingSource, string> = {
  budget: 'เงินงบประมาณ',
  non_budget: 'เงินนอกงบประมาณ',
  revolving_fund: 'เงินทดรองราชการ',
};

export interface ExpenseCategoryPreset {
  label: string;
  defaultDescription: string;
  defaultUnit: string;
  defaultRate?: number;
  hidePeopleCount?: boolean;
}

export const EXPENSE_CATEGORY_PRESETS: readonly ExpenseCategoryPreset[] = [
  {
    label: 'เบี้ยเลี้ยงเดินทางไปราชการ (240.-บาท)',
    defaultDescription: 'เบี้ยเลี้ยงเดินทางไปราชการ',
    defaultUnit: 'วัน/คน',
    defaultRate: 240,
  },
  {
    label: 'ค่าน้ำมันเชื้อเพลิง',
    defaultDescription: 'ค่าน้ำมันเชื้อเพลิง',
    defaultUnit: 'วัน',
    hidePeopleCount: true,
  },
  {
    label: 'ค่าตกแต่งสถานที่',
    defaultDescription: 'ค่าตกแต่งสถานที่',
    defaultUnit: 'วัน',
    hidePeopleCount: true,
  },
  {
    label: 'ค่าพาหนะผู้ร่วมประชุม',
    defaultDescription: 'ค่าพาหนะผู้ร่วมประชุม',
    defaultUnit: 'คน',
  },
  {
    label: 'ค่าอาหารกลางวัน',
    defaultDescription: 'ค่าอาหารกลางวัน',
    defaultUnit: 'คน/มื้อ',
  },
  {
    label: 'ค่าอาหารครบมื้อ',
    defaultDescription: 'ค่าอาหารครบมื้อ',
    defaultUnit: 'คน/วัน',
  },
  {
    label: 'ค่าอาหารว่างและเครื่องดื่ม',
    defaultDescription: 'ค่าอาหารว่างและเครื่องดื่ม',
    defaultUnit: 'คน/มื้อ',
  },
  {
    label: 'ค่าสมนาคุณวิทยากร',
    defaultDescription: 'ค่าสมนาคุณวิทยากร',
    defaultUnit: 'ชั่วโมง',
  },
  {
    label: 'ค่าวิทยากรบุคคลของรัฐ',
    defaultDescription: 'ค่าวิทยากรบุคคลของรัฐ',
    defaultUnit: 'ชั่วโมง',
  },
  {
    label: 'ค่าวิทยากรบุคคลภายนอก',
    defaultDescription: 'ค่าวิทยากรบุคคลภายนอก',
    defaultUnit: 'ชั่วโมง',
  },
  {
    label: 'ค่าเช่าสถานที่',
    defaultDescription: 'ค่าเช่าสถานที่',
    defaultUnit: 'วัน',
    hidePeopleCount: true,
  },
  {
    label: 'ค่าใช้จ่ายอื่น ๆ (ระบุเอง)',
    defaultDescription: '',
    defaultUnit: 'รายการ',
  },
] as const;

export const EXPENSE_CATEGORIES = EXPENSE_CATEGORY_PRESETS.map((p) => p.label);

export function isRateAndDaysOnlyCategory(category?: string): boolean {
  if (!category) return false;
  return EXPENSE_CATEGORY_PRESETS.some(
    (preset) => preset.label === category && preset.hidePeopleCount === true
  );
}

export interface StatusMeta {
  label: string;
  shortLabel: string;
  description: string;
  textColor: string;
  dotColor: string;
  stepIndex: number; // 0..5 for pipeline progress, -1 for returned/rejected
}

export const LOAN_STATUS_META: Record<LoanStatus, StatusMeta> = {
  draft: {
    label: 'ฉบับร่าง',
    shortLabel: 'ฉบับร่าง',
    description: 'บันทึกไว้ชั่วคราว รอผู้ยืมตรวจสอบและยื่นคำขอ',
    textColor: 'text-slate-600',
    dotColor: 'bg-slate-400',
    stepIndex: 0,
  },
  submitted: {
    label: 'รอการเงินตรวจสอบ',
    shortLabel: 'รอการเงินตรวจ',
    description: 'ยื่นสัญญา แบบ 8500 แล้ว รอเจ้าหน้าที่การเงินตรวจสอบความถูกต้อง',
    textColor: 'text-sky-700',
    dotColor: 'bg-sky-600',
    stepIndex: 1,
  },
  finance_verified: {
    label: 'รอผู้มีอำนาจอนุมัติ',
    shortLabel: 'รออนุมัติ',
    description: 'การเงินตรวจสอบระเบียบและงบประมาณแล้ว รอหัวหน้าส่วนราชการลงนามอนุมัติ',
    textColor: 'text-indigo-700',
    dotColor: 'bg-indigo-600',
    stepIndex: 2,
  },
  approved: {
    label: 'อนุมัติแล้ว / รอจ่ายเงิน',
    shortLabel: 'รอจ่ายเงิน',
    description: 'ผู้อนุมัติลงนามสัญญาแล้ว รอกองคลังดำเนินการโอนหรือจ่ายเงินยืม',
    textColor: 'text-teal-700',
    dotColor: 'bg-teal-600',
    stepIndex: 3,
  },
  disbursed: {
    label: 'จ่ายเงินแล้ว / รอส่งใช้',
    shortLabel: 'รอส่งใช้เงินยืม',
    description: 'ผู้ยืมรับเงินเรียบร้อยแล้ว อยู่ระหว่างปฏิบัติราชการและรอส่งใบสำคัญคู่จ่าย',
    textColor: 'text-amber-700',
    dotColor: 'bg-amber-600',
    stepIndex: 4,
  },
  settlement_submitted: {
    label: 'ยื่นส่งใช้แล้ว / รอตรวจรับ',
    shortLabel: 'รอตรวจใบสำคัญ',
    description: 'ผู้ยืมส่งใบสำคัญคู่จ่ายและเงินเหลือคืนแล้ว รอการเงินตรวจรับปิดสัญญา',
    textColor: 'text-blue-700',
    dotColor: 'bg-blue-600',
    stepIndex: 4,
  },
  settled: {
    label: 'ปิดสัญญาแล้ว',
    shortLabel: 'ปิดสัญญาแล้ว',
    description: 'ส่งใช้เงินยืมและตรวจรับใบสำคัญคู่จ่ายครบถ้วนตามสัญญา',
    textColor: 'text-emerald-700',
    dotColor: 'bg-emerald-600',
    stepIndex: 5,
  },
  returned: {
    label: 'ส่งกลับแก้ไข',
    shortLabel: 'ส่งกลับแก้ไข',
    description: 'เอกสารหรือรายการประมาณการไม่ครบถ้วน กรุณาแก้ไขและยื่นคำขอใหม่',
    textColor: 'text-orange-700',
    dotColor: 'bg-orange-600',
    stepIndex: -1,
  },
  rejected: {
    label: 'ไม่อนุมัติ',
    shortLabel: 'ไม่อนุมัติ',
    description: 'ผู้มีอำนาจพิจารณาไม่อนุมัติสัญญาการยืมเงินฉบับนี้',
    textColor: 'text-red-700',
    dotColor: 'bg-red-600',
    stepIndex: -1,
  },
};

export const WORKFLOW_STEPS = [
  { key: 'draft', label: 'จัดทำสัญญา' },
  { key: 'submitted', label: 'ยื่นคำขอ' },
  { key: 'finance_verified', label: 'การเงินตรวจสอบ' },
  { key: 'approved', label: 'อนุมัติสัญญา' },
  { key: 'disbursed', label: 'จ่ายเงิน / ส่งใช้' },
  { key: 'settled', label: 'ปิดสัญญา' },
] as const;

export const ACTION_LABELS: Record<AuditAction, string> = {
  created: 'สร้างสัญญา แบบ 8500',
  submitted: 'ยื่นขออนุมัติยืมเงิน',
  finance_verified: 'การเงินตรวจสอบผ่าน',
  approved: 'ผู้มีอำนาจลงนามอนุมัติ',
  disbursed: 'บันทึกการจ่ายเงินยืม',
  settlement_submitted: 'ยื่นใบสำคัญส่งใช้เงินยืม',
  settled: 'ตรวจรับและปิดสัญญา',
  returned: 'ส่งกลับให้แก้ไข',
  rejected: 'ไม่อนุมัติคำขอ',
  updated: 'ปรับปรุงข้อมูลสัญญา',
};
