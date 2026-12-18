import React, { useMemo, useState } from 'react';
import { Eye, FileText, Plus, Printer, Save, Settings2, Trash2 } from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  EXPENSE_CATEGORY_PRESETS,
  isRateAndDaysOnlyCategory,
  type ExpenseItem,
  type LoanContract8500,
  type LoanType,
  type UserProfile,
} from '../types/loan';
import type { LoanFormInput } from '../services/loanService';
import { Form8500PrintView } from './Form8500PrintView';
import { BorrowerCombobox } from './BorrowerCombobox';
import { ProjectManagerModal, type ProjectListChangeMeta } from './ProjectManagerModal';
import {
  addDaysISO,
  formatCurrency,
  formatExpenseLineFor8500,
  formatThaiDate,
  getCurrentFiscalYearBE,
  getTodayISO,
  stripRedundantAllowanceRate,
  toThaiBahtText,
} from '../utils/thaiFormat';

interface LoanForm8500Props {
  profile: UserProfile;
  existingLoan?: LoanContract8500 | null;
  projectOptions: string[];
  onUpdateProjectOptions: (nextProjects: string[]) => Promise<void>;
  onSave: (input: LoanFormInput, openPrintAfter: boolean) => Promise<void>;
  onCancel?: () => void;
}

interface EditableExpenseRow {
  category: string;
  description: string;
  quantity: string;
  unit: string;
  unitPrice: string;
  days: string;
  customDescription: boolean;
}

const DEFAULT_PRESET = EXPENSE_CATEGORY_PRESETS[0];

const EXPENSE_FOR_OPTIONS = [
  'ค่าใช้จ่ายดำเนินโครงการ',
  'ค่าใช้จ่ายเดินทางไปราชการ',
  'ค่าใช้จ่ายในการประชุม',
] as const;

const CUSTOM_PROJECT_VALUE = '__custom__';

function parseExpenseForField(
  raw: string | undefined,
  availableProjects: readonly string[]
): {
  expenseFor: string;
  projectSelect: string;
  customProject: string;
} {
  const trimmed = (raw || '').trim();
  if (!trimmed || trimmed === '-') {
    return { expenseFor: '', projectSelect: '', customProject: '' };
  }

  let expenseFor = '';
  let remainder = trimmed;
  for (const option of EXPENSE_FOR_OPTIONS) {
    if (trimmed === option) {
      return { expenseFor: option, projectSelect: '', customProject: '' };
    }
    if (trimmed.startsWith(`${option} `)) {
      expenseFor = option;
      remainder = trimmed.slice(option.length).trim();
      break;
    }
  }

  if (!remainder) {
    return { expenseFor, projectSelect: '', customProject: '' };
  }

  const normalizedRemainder = remainder.replace(/^โครงการ/, '').trim();
  const matchedProject = availableProjects.find(
    (opt) => opt === remainder || opt === normalizedRemainder
  );
  if (matchedProject) {
    return { expenseFor, projectSelect: matchedProject, customProject: '' };
  }

  return { expenseFor, projectSelect: CUSTOM_PROJECT_VALUE, customProject: remainder };
}

function buildExpenseForLine(
  expenseFor: string,
  projectSelect: string,
  customProject: string
): string {
  const resolvedProject =
    projectSelect === CUSTOM_PROJECT_VALUE ? customProject.trim() : projectSelect.trim();
  return [expenseFor.trim(), resolvedProject].filter(Boolean).join(' ').slice(0, 160);
}

function createEmptyRow(presetIndex = 0): EditableExpenseRow {
  const preset = EXPENSE_CATEGORY_PRESETS[presetIndex] ?? DEFAULT_PRESET;
  return {
    category: preset.label,
    description: preset.defaultDescription,
    quantity: '1',
    unit: preset.defaultUnit,
    unitPrice: preset.defaultRate !== undefined ? String(preset.defaultRate) : '',
    days: '1',
    customDescription: false,
  };
}

export function LoanForm8500({
  profile,
  existingLoan,
  projectOptions,
  onUpdateProjectOptions,
  onSave,
  onCancel,
}: LoanForm8500Props) {
  const isEditing = Boolean(existingLoan);
  const today = getTodayISO();

  const [agencyHeadTitle, setAgencyHeadTitle] = useState(
    existingLoan?.agencyHeadTitle || 'ผอ.รมน.จังหวัด ส.ห.'
  );
  const [contractNo, setContractNo] = useState(existingLoan?.contractNo || '');
  const [fiscalYear, setFiscalYear] = useState(
    existingLoan?.fiscalYear || getCurrentFiscalYearBE()
  );

  const [borrowerName, setBorrowerName] = useState(existingLoan?.borrowerName || '');
  const [borrowerPosition, setBorrowerPosition] = useState(
    existingLoan?.borrowerPosition || 'เจ้าหน้าที่ธุรการ กอ.รมน.จังหวัด ส.ห.'
  );
  const [borrowerDepartment, setBorrowerDepartment] = useState(
    existingLoan?.borrowerDepartment || 'กอ.รมน.จังหวัด ส.ห.'
  );
  const initialExpenseFor = useMemo(
    () => parseExpenseForField(existingLoan?.referenceDocNo, projectOptions),
    // Initialize once per contract key mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [existingLoan?.referenceDocNo]
  );
  const [expenseFor, setExpenseFor] = useState(initialExpenseFor.expenseFor);
  const [projectSelect, setProjectSelect] = useState(initialExpenseFor.projectSelect);
  const [customProject, setCustomProject] = useState(initialExpenseFor.customProject);
  const [showProjectManager, setShowProjectManager] = useState(false);
  const combinedReferenceDocNo = useMemo(
    () => buildExpenseForLine(expenseFor, projectSelect, customProject),
    [expenseFor, projectSelect, customProject]
  );

  const initialLoanType: LoanType =
    existingLoan?.loanType ||
    (initialExpenseFor.expenseFor === 'ค่าใช้จ่ายเดินทางไปราชการ'
      ? 'official_travel'
      : 'other_official');
  const initialBorrowDate = existingLoan?.neededDate || today;
  const [loanType, setLoanType] = useState<LoanType>(initialLoanType);
  const [borrowDate, setBorrowDate] = useState(initialBorrowDate);
  const [dueDate, setDueDate] = useState(
    existingLoan
      ? existingLoan.dueDate || ''
      : addDaysISO(initialBorrowDate, initialLoanType === 'official_travel' ? 15 : 30)
  );

  const [purpose, setPurpose] = useState(existingLoan?.purpose || '');
  const [rows, setRows] = useState<EditableExpenseRow[]>(() => {
    if (existingLoan?.items?.length) {
      const validLabels = new Set(EXPENSE_CATEGORY_PRESETS.map((p) => p.label));
      return existingLoan.items.map((item) => {
        const legacyPeople = item.people && item.people > 1 ? item.people : 1;
        const effectiveQty = (item.quantity || 1) * legacyPeople;
        const hasExplicitFormula = /[x×]\s*[0-9๐-๙]/i.test(item.description || '');
        const cleanedDescription = hasExplicitFormula
          ? item.description
          : stripRedundantAllowanceRate(item.description || '') || item.description;
        return {
          category: validLabels.has(item.category)
            ? item.category
            : EXPENSE_CATEGORY_PRESETS[EXPENSE_CATEGORY_PRESETS.length - 1].label,
          description: cleanedDescription,
          quantity: String(effectiveQty),
          unit: item.unit || 'รายการ',
          unitPrice: String(item.unitPrice ?? item.amount ?? 0),
          days: String(item.days ?? 1),
          customDescription: true,
        };
      });
    }
    return [createEmptyRow(0)];
  });

  // Signatories & receipt channel saved directly with the form
  const [financeReviewerName, setFinanceReviewerName] = useState(
    existingLoan?.financeReviewerName ?? 'ร.อ.หญิง วรรณวิษา อินทร์อ่อน'
  );
  const [financeReviewerPosition, setFinanceReviewerPosition] = useState(
    existingLoan?.financeReviewerPosition ?? 'เจ้าหน้าที่การเงิน กอ.รมน.จังหวัด ส.ห.'
  );
  const [approverName, setApproverName] = useState(
    existingLoan?.approverName ?? 'พ.อ.(พ.)อภิชัย จูสนิท'
  );
  const [approverPosition1, setApproverPosition1] = useState(
    existingLoan?.approverPosition1 ?? 'รอง ผอ.รมน.จังหวัด ส.ห. ปฏิบัติราชการแทน'
  );
  const [approverPosition2, setApproverPosition2] = useState(
    existingLoan?.approverPosition2 ?? 'ผอ.รมน.จังหวัด ส.ห.'
  );
  const [disbursementRefNo, setDisbursementRefNo] = useState(
    existingLoan?.disbursementRefNo || 'KTB Corp.'
  );

  const [showLivePreview, setShowLivePreview] = useState(false);
  const [savingMode, setSavingMode] = useState<'save' | 'print' | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const computeAutoDueDate = (baseDate: string, targetLoanType: LoanType): string => {
    if (!baseDate) return '';
    return addDaysISO(baseDate, targetLoanType === 'official_travel' ? 15 : 30);
  };

  const handleExpenseForChange = (nextExpenseFor: string) => {
    setExpenseFor(nextExpenseFor);
    const nextLoanType: LoanType =
      nextExpenseFor === 'ค่าใช้จ่ายเดินทางไปราชการ' ? 'official_travel' : 'other_official';
    setLoanType(nextLoanType);
    setDueDate(computeAutoDueDate(borrowDate, nextLoanType));
  };

  const handleBorrowDateChange = (nextBorrowDate: string) => {
    setBorrowDate(nextBorrowDate);
    setDueDate(computeAutoDueDate(nextBorrowDate, loanType));
  };

  const handleLoanTypeChange = (nextLoanType: LoanType) => {
    setLoanType(nextLoanType);
    setDueDate(computeAutoDueDate(borrowDate, nextLoanType));
  };

  const handleSaveProjectOptions = async (
    nextProjects: string[],
    meta?: ProjectListChangeMeta
  ) => {
    await onUpdateProjectOptions(nextProjects);
    if (meta?.renamedFrom && meta?.renamedTo && projectSelect === meta.renamedFrom) {
      setProjectSelect(meta.renamedTo);
    } else if (meta?.deletedName && projectSelect === meta.deletedName) {
      setProjectSelect('');
    } else if (
      projectSelect &&
      projectSelect !== CUSTOM_PROJECT_VALUE &&
      !nextProjects.includes(projectSelect)
    ) {
      setProjectSelect('');
    }
  };

  const normalizedItems: ExpenseItem[] = useMemo(
    () =>
      rows.map((r) => {
        const rateAndDaysOnly = isRateAndDaysOnlyCategory(r.category);
        const qty = rateAndDaysOnly ? 1 : Math.max(0, Number(r.quantity) || 0);
        const rate = Math.max(0, Number(r.unitPrice) || 0);
        const days = Math.max(0, Number(r.days) || 0);
        const amount = Math.round(qty * rate * days * 100) / 100;
        return {
          category: r.category,
          description: r.description,
          quantity: rateAndDaysOnly ? 1 : qty > 0 ? qty : 1,
          unit: r.unit || 'รายการ',
          unitPrice: rate,
          days: days > 0 ? days : 1,
          amount,
        };
      }),
    [rows]
  );

  const totalAmount = useMemo(
    () =>
      Math.round(
        normalizedItems.reduce((sum, item) => sum + item.amount, 0) * 100
      ) / 100,
    [normalizedItems]
  );

  const fillTemplateExample = () => {
    setAgencyHeadTitle('ผอ.รมน.จังหวัด ส.ห.');
    setContractNo('');
    setFiscalYear(getCurrentFiscalYearBE());
    setBorrowDate(today);
    setLoanType('official_travel');
    setDueDate(addDaysISO(today, 15));
    setBorrowerName('จ.ส.อ.กฤติภพ ปล้องอ้วน');
    setBorrowerPosition('เจ้าหน้าที่ธุรการ กอ.รมน.จังหวัด ส.ห.');
    setBorrowerDepartment('กอ.รมน.จังหวัด ส.ห.');
    setExpenseFor('ค่าใช้จ่ายเดินทางไปราชการ');
    setProjectSelect(projectOptions[0] || '');
    setCustomProject('');
    setPurpose('ยืมค่าใช้จ่ายเดินทางเจ้าหน้าที่ประชาสัมพันธ์ โครงการเพชรในตม ประจำปี 2569');
    setRows([
      {
        category: EXPENSE_CATEGORY_PRESETS[0].label,
        description: 'เบี้ยเลี้ยงเดินทางไปราชการ (ไป-กลับ)',
        quantity: '5',
        unit: 'คน',
        unitPrice: '240',
        days: '5',
        customDescription: true,
      },
    ]);
    setFinanceReviewerName('ร.อ.หญิง วรรณวิษา อินทร์อ่อน');
    setFinanceReviewerPosition('เจ้าหน้าที่การเงิน กอ.รมน.จังหวัด ส.ห.');
    setApproverName('พ.อ.(พ.)อภิชัย จูสนิท');
    setApproverPosition1('รอง ผอ.รมน.จังหวัด ส.ห. ปฏิบัติราชการแทน');
    setApproverPosition2('ผอ.รมน.จังหวัด ส.ห.');
    setDisbursementRefNo('KTB Corp.');
    setFormError(null);
  };

  const handleCategoryChange = (idx: number, nextCategory: string) => {
    const preset = EXPENSE_CATEGORY_PRESETS.find((p) => p.label === nextCategory);
    setRows((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        const nextRate =
          preset?.defaultRate !== undefined
            ? String(preset.defaultRate)
            : row.unitPrice === '240' && row.category === DEFAULT_PRESET.label
            ? ''
            : row.unitPrice;
        const updated: EditableExpenseRow = {
          ...row,
          category: nextCategory,
          quantity: preset?.hidePeopleCount ? '1' : row.quantity || '1',
          unit: preset?.defaultUnit || 'รายการ',
          unitPrice: nextRate,
        };
        if (!row.customDescription || !row.description.trim()) {
          updated.description = preset?.defaultDescription || '';
          updated.customDescription = false;
        }
        return updated;
      })
    );
  };

  const updateRowField = (
    idx: number,
    field: 'description' | 'quantity' | 'unitPrice' | 'days',
    val: string
  ) => {
    setRows((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        if (field === 'description') {
          return { ...row, description: val, customDescription: val.trim().length > 0 };
        }
        return { ...row, [field]: val };
      })
    );
  };

  const addRow = () => {
    if (rows.length >= BLUEPRINT_LIMITS.maxItems) return;
    setRows((prev) => [...prev, createEmptyRow(1)]);
  };

  const removeRow = (idx: number) => {
    if (rows.length <= 1) return;
    setRows((prev) => prev.filter((_, i) => i !== idx));
  };

  const buildInput = (): LoanFormInput => ({
    contractNo: contractNo.trim(),
    fiscalYear: BLUEPRINT_LIMITS.fiscalYearPattern.test(fiscalYear.trim())
      ? fiscalYear.trim()
      : getCurrentFiscalYearBE(),
    borrowerName: borrowerName.trim(),
    borrowerPosition: borrowerPosition.trim(),
    borrowerDepartment: borrowerDepartment.trim(),
    agencyHeadTitle: agencyHeadTitle.trim(),
    loanType,
    fundingSource: 'budget',
    referenceDocNo: combinedReferenceDocNo,
    purpose: purpose.trim(),
    activityStartDate: borrowDate || '',
    activityEndDate: borrowDate || '',
    neededDate: borrowDate || '',
    dueDate: dueDate || '',
    items: normalizedItems
      .map((item) => ({
        ...item,
        description: item.description.trim() || item.category,
      }))
      .filter((item) => item.description.length > 0 && item.amount > 0),
    financeReviewerName: financeReviewerName.trim(),
    financeReviewerPosition: financeReviewerPosition.trim(),
    financeVerifiedDate: borrowDate || '',
    approverName: approverName.trim(),
    approverPosition1: approverPosition1.trim(),
    approverPosition2: approverPosition2.trim(),
    approvedDate: borrowDate || '',
    disbursedDate: borrowDate || '',
    disbursementRefNo: disbursementRefNo.trim() || 'KTB Corp.',
  });

  const handleSaveAction = async (openPrintAfter: boolean) => {
    setFormError(null);

    if (!borrowerName.trim()) {
      setFormError('กรุณาเลือกหรือกรอกชื่อ-สกุล ผู้ยืม');
      return;
    }
    if (!purpose.trim()) {
      setFormError('กรุณากรอกหัวข้อหรือรายละเอียดการยืมเงิน');
      return;
    }
    const validItems = normalizedItems.filter(
      (item) => (item.description.trim().length > 0 || item.category.length > 0) && item.amount > 0
    );
    if (validItems.length === 0) {
      setFormError('กรุณาระบุประเภทค่าใช้จ่ายและจำนวนเงินอย่างน้อย 1 รายการ');
      return;
    }
    if (totalAmount <= 0 || totalAmount > BLUEPRINT_LIMITS.maxAmount) {
      setFormError('กรุณาระบุจำนวนเงินรวมมากกว่า 0 บาท');
      return;
    }

    setSavingMode(openPrintAfter ? 'print' : 'save');
    try {
      await onSave(buildInput(), openPrintAfter);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'ไม่สามารถบันทึกข้อมูลได้');
    } finally {
      setSavingMode(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void handleSaveAction(false);
  };

  const previewLoan: LoanContract8500 = useMemo(
    () => ({
      id: existingLoan?.id || 'preview',
      contractNo: contractNo.trim(),
      fiscalYear: fiscalYear.trim() || getCurrentFiscalYearBE(),
      ownerId: profile.uid,
      borrowerName: borrowerName.trim() || '................................',
      borrowerPosition: borrowerPosition.trim(),
      borrowerDepartment: borrowerDepartment.trim(),
      agencyHeadTitle: agencyHeadTitle.trim(),
      loanType,
      fundingSource: 'budget',
      referenceDocNo: combinedReferenceDocNo,
      purpose: purpose.trim() || '................................',
      activityStartDate: borrowDate,
      activityEndDate: borrowDate,
      neededDate: borrowDate,
      dueDate,
      items: normalizedItems.map((i) => ({
        ...i,
        description: i.description.trim() || i.category,
      })),
      totalAmount,
      status: 'draft',
      statusRemark: '',
      financeReviewerName: financeReviewerName.trim(),
      financeReviewerPosition: financeReviewerPosition.trim(),
      financeVerifiedDate: borrowDate,
      approverName: approverName.trim(),
      approverPosition1: approverPosition1.trim(),
      approverPosition2: approverPosition2.trim(),
      approvedDate: borrowDate,
      disbursedDate: borrowDate,
      disbursementRefNo: disbursementRefNo.trim() || 'KTB Corp.',
      settlementReceiptAmount: 0,
      settlementCashReturn: 0,
      settlementRefNo: '',
      settlementNote: '',
      settledDate: '',
    }),
    [
      existingLoan?.id,
      contractNo,
      fiscalYear,
      profile.uid,
      borrowerName,
      borrowerPosition,
      borrowerDepartment,
      agencyHeadTitle,
      loanType,
      combinedReferenceDocNo,
      purpose,
      borrowDate,
      dueDate,
      normalizedItems,
      totalAmount,
      financeReviewerName,
      financeReviewerPosition,
      approverName,
      approverPosition1,
      approverPosition2,
      disbursementRefNo,
    ]
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-5 max-w-5xl mx-auto">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900">
            {isEditing ? 'แก้ไขแบบสัญญาการยืมเงิน (แบบ 8500)' : 'แบบฟอร์มสัญญาการยืมเงิน (แบบ 8500)'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            กรอกข้อมูลสัญญา เลือกผู้ยืมและประเภทค่าใช้จ่าย บันทึก และพิมพ์เอกสารขนาด A4 ได้ทันที
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isEditing && (
            <button
              type="button"
              onClick={fillTemplateExample}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5" />
              เติมตัวอย่างสัญญา
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowLivePreview((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
              showLivePreview
                ? 'bg-[#0F294A] text-white border-[#0F294A]'
                : 'bg-white text-[#0F294A] border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            {showLivePreview ? 'กลับไปแก้ไขแบบฟอร์ม' : 'ดูตัวอย่างแบบ 8500'}
          </button>
        </div>
      </div>

      {formError && (
        <div className="no-print bg-red-50 border border-red-200 rounded-md px-4 py-3 text-xs text-red-800">
          {formError}
        </div>
      )}

      {showLivePreview ? (
        <div className="space-y-4">
          <Form8500PrintView loan={previewLoan} />
          <div className="no-print flex flex-wrap items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowLivePreview(false)}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer whitespace-nowrap"
            >
              กลับไปแก้ไขข้อมูล
            </button>
            <button
              type="submit"
              disabled={savingMode !== null}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F294A] hover:bg-[#173B69] rounded-md cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {savingMode === 'save' ? 'กำลังบันทึก...' : 'บันทึกสัญญา'}
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            {/* Section 1: Header & Borrower */}
            <section className="p-6 space-y-4">
              <h2 className="text-sm font-semibold text-slate-900">1. ข้อมูลหัวสัญญาและผู้ยืม</h2>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    ยื่นต่อ
                  </label>
                  <input
                    type="text"
                    value={agencyHeadTitle}
                    onChange={(e) => setAgencyHeadTitle(e.target.value)}
                    maxLength={BLUEPRINT_LIMITS.agencyHeadTitleMax}
                    placeholder="เช่น ผอ.รมน.จังหวัด ส.ห."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    เลขที่สัญญา (เว้นว่างได้)
                  </label>
                  <input
                    type="text"
                    value={contractNo}
                    onChange={(e) => setContractNo(e.target.value)}
                    maxLength={BLUEPRINT_LIMITS.contractNoMax}
                    placeholder={`เว้นว่างเป็น / ${fiscalYear}`}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    ปีงบประมาณ (พ.ศ.)
                  </label>
                  <input
                    type="text"
                    value={fiscalYear}
                    onChange={(e) => setFiscalYear(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    maxLength={4}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="borrower-name-combobox" className="block text-xs font-medium text-slate-700 mb-1.5">
                    ชื่อ-สกุล ผู้ยืม (ค้นหา / เลือกจากบัญชี) *
                  </label>
                  <BorrowerCombobox
                    id="borrower-name-combobox"
                    value={borrowerName}
                    onChange={setBorrowerName}
                    maxLength={BLUEPRINT_LIMITS.displayNameMax}
                    required
                    placeholder="พิมพ์ค้นหา หรือเลือกชื่อผู้ยืม..."
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    ตำแหน่ง
                  </label>
                  <input
                    type="text"
                    value={borrowerPosition}
                    onChange={(e) => setBorrowerPosition(e.target.value)}
                    maxLength={BLUEPRINT_LIMITS.positionMax}
                    placeholder="เช่น เจ้าหน้าที่ธุรการ กอ.รมน.จังหวัด ส.ห."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    สังกัด
                  </label>
                  <input
                    type="text"
                    value={borrowerDepartment}
                    onChange={(e) => setBorrowerDepartment(e.target.value)}
                    maxLength={BLUEPRINT_LIMITS.departmentMax}
                    placeholder="เช่น กอ.รมน.จังหวัด ส.ห."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    เพื่อเป็นค่าใช้จ่าย
                  </label>
                  <select
                    value={expenseFor}
                    onChange={(e) => handleExpenseForChange(e.target.value)}
                    aria-label="เพื่อเป็นค่าใช้จ่าย"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A]"
                  >
                    <option value="">— ไม่ระบุ (เว้นเส้นประ) —</option>
                    {EXPENSE_FOR_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label className="block text-xs font-medium text-slate-700">
                      โครงการ
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowProjectManager(true)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0F294A] hover:underline cursor-pointer"
                    >
                      <Settings2 className="w-3 h-3" />
                      แก้ไข / เพิ่ม / ลบโครงการ
                    </button>
                  </div>
                  <select
                    value={projectSelect}
                    onChange={(e) => setProjectSelect(e.target.value)}
                    aria-label="โครงการ"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A]"
                  >
                    <option value="">— เลือกโครงการ —</option>
                    {projectOptions.map((project) => (
                      <option key={project} value={project}>
                        {project}
                      </option>
                    ))}
                    <option value={CUSTOM_PROJECT_VALUE}>อื่น ๆ (ระบุเอง)</option>
                  </select>
                  {projectSelect === CUSTOM_PROJECT_VALUE && (
                    <input
                      type="text"
                      value={customProject}
                      onChange={(e) => setCustomProject(e.target.value)}
                      maxLength={120}
                      placeholder="ระบุชื่อโครงการ..."
                      className="mt-2 w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A]"
                    />
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    วันที่ยืม *
                  </label>
                  <input
                    type="date"
                    value={borrowDate}
                    onChange={(e) => handleBorrowDateChange(e.target.value)}
                    aria-label="วันที่ยืม"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A]"
                  />
                  {borrowDate && (
                    <p className="mt-1 text-[11px] text-slate-500">
                      {formatThaiDate(borrowDate, 'full')}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    เงื่อนไขกำหนดส่งใช้ตามระเบียบ
                  </label>
                  <select
                    value={loanType}
                    onChange={(e) => handleLoanTypeChange(e.target.value as LoanType)}
                    aria-label="เงื่อนไขกำหนดส่งใช้ตามระเบียบ"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A]"
                  >
                    <option value="official_travel">ภายใน 15 วัน (ค่าใช้จ่ายเดินทางไปราชการ)</option>
                    <option value="other_official">ภายใน 30 วัน (ค่าใช้จ่ายอื่น ๆ)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    วันครบกำหนดสัญญายืม (คำนวณอัตโนมัติ)
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    aria-label="วันครบกำหนดสัญญายืม"
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A]"
                  />
                  <p className="mt-1 text-[11px] text-slate-500">
                    {dueDate
                      ? `ครบกำหนด ${formatThaiDate(dueDate)} (+${loanType === 'official_travel' ? 15 : 30} วัน)`
                      : `เว้นว่างเป็น ....../....../${fiscalYear.slice(-2)}`}
                  </p>
                </div>
              </div>
            </section>

            {/* Section 2: Purpose & Selectable Expense Categories (จำนวน × อัตรา × วัน) */}
            <section className="p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    2. รายละเอียดและจำนวนเงินที่ขอยืม
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    เลือกประเภทค่าใช้จ่ายที่ต้องการยืม ปรับรายละเอียดเพิ่มเติม และระบุจำนวน (คน) × อัตรา (บาท) × วัน
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addRow}
                  disabled={rows.length >= BLUEPRINT_LIMITS.maxItems}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F294A] bg-slate-100 hover:bg-slate-200 disabled:opacity-50 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  เพิ่มรายการค่าใช้จ่าย
                </button>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  หัวข้อโครงการ / วัตถุประสงค์ในการยืม *
                </label>
                <input
                  type="text"
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  maxLength={BLUEPRINT_LIMITS.purposeMax}
                  required
                  placeholder="เช่น ยืมค่าใช้จ่ายเดินทางเจ้าหน้าที่ประชาสัมพันธ์ โครงการเพชรในตม ประจำปี 2569"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A]"
                />
              </div>

              <div className="border border-slate-200 rounded-md divide-y divide-slate-200">
                {rows.map((row, idx) => {
                  const currentItem = normalizedItems[idx];
                  const lineAmount = currentItem?.amount ?? 0;
                  const hidePeopleCount = isRateAndDaysOnlyCategory(row.category);
                  const form8500PreviewLine = currentItem
                    ? formatExpenseLineFor8500(currentItem, true)
                    : '';
                  return (
                    <div key={idx} className="p-4 space-y-3 bg-white">
                      {/* Row Top: Category + Description + Delete */}
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                        <div className="md:col-span-4">
                          <label className="block text-[11px] font-medium text-slate-600 mb-1">
                            รายการที่ {idx + 1}: ประเภทค่าใช้จ่าย *
                          </label>
                          <select
                            value={row.category}
                            onChange={(e) => handleCategoryChange(idx, e.target.value)}
                            aria-label="ประเภทค่าใช้จ่าย"
                            className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A]"
                          >
                            {EXPENSE_CATEGORY_PRESETS.map((preset) => (
                              <option key={preset.label} value={preset.label}>
                                {preset.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="md:col-span-7">
                          <label className="block text-[11px] font-medium text-slate-600 mb-1">
                            รายละเอียดเพิ่มเติม *
                          </label>
                          <input
                            type="text"
                            value={row.description}
                            onChange={(e) => updateRowField(idx, 'description', e.target.value)}
                            maxLength={BLUEPRINT_LIMITS.itemDescriptionMax}
                            required
                            placeholder="ระบุรายละเอียด เช่น เบี้ยเลี้ยงเดินทางไปราชการ (ไป-กลับ)"
                            className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A]"
                          />
                        </div>

                        <div className="md:col-span-1 flex justify-end">
                          <button
                            type="button"
                            onClick={() => removeRow(idx)}
                            disabled={rows.length <= 1}
                            aria-label="ลบรายการ"
                            title="ลบรายการนี้"
                            className="p-2 text-slate-400 hover:text-red-600 disabled:opacity-30 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Row Bottom: [จำนวน (คน) ×] อัตรา (บาท) × วัน = รวมเงิน */}
                      <div className="bg-slate-50 border border-slate-200/80 rounded-md px-3 py-2.5 space-y-2">
                        <div className="flex flex-wrap items-end justify-between gap-3">
                          <div className="flex flex-wrap items-end gap-2">
                            {!hidePeopleCount && (
                              <>
                                <div className="w-24">
                                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                                    จำนวน (คน)
                                  </label>
                                  <input
                                    type="number"
                                    min={0.01}
                                    max={10000}
                                    step="any"
                                    value={row.quantity}
                                    onChange={(e) => updateRowField(idx, 'quantity', e.target.value)}
                                    aria-label="จำนวน (คน)"
                                    className="w-full px-2 py-1.5 text-xs text-right font-mono tabular-nums bg-white border border-slate-300 rounded focus:outline-none focus:border-[#0F294A]"
                                  />
                                </div>

                                <span className="pb-1.5 text-xs font-semibold text-slate-400">×</span>
                              </>
                            )}

                            <div className="w-28">
                              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                                อัตรา (บาท) *
                              </label>
                              <input
                                type="number"
                                min={0}
                                max={BLUEPRINT_LIMITS.maxAmount}
                                step="0.01"
                                value={row.unitPrice}
                                onChange={(e) => updateRowField(idx, 'unitPrice', e.target.value)}
                                required
                                placeholder="0.00"
                                aria-label="อัตรา (บาท)"
                                className="w-full px-2 py-1.5 text-xs text-right font-mono tabular-nums bg-white border border-slate-300 rounded focus:outline-none focus:border-[#0F294A]"
                              />
                            </div>

                            <span className="pb-1.5 text-xs font-semibold text-slate-400">×</span>

                            <div className="w-24">
                              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                                วัน
                              </label>
                              <input
                                type="number"
                                min={0.01}
                                max={366}
                                step="any"
                                value={row.days}
                                onChange={(e) => updateRowField(idx, 'days', e.target.value)}
                                aria-label="วัน"
                                className="w-full px-2 py-1.5 text-xs text-right font-mono tabular-nums bg-white border border-slate-300 rounded focus:outline-none focus:border-[#0F294A]"
                              />
                            </div>
                          </div>

                          <div className="text-right pb-0.5 ml-auto">
                            <span className="text-[11px] text-slate-500 mr-2">รวมรายการนี้</span>
                            <span className="text-sm font-bold font-mono tabular-nums text-[#0F294A]">
                              {formatCurrency(lineAmount)} บาท
                            </span>
                          </div>
                        </div>

                        {form8500PreviewLine && (
                          <div className="pt-1.5 border-t border-slate-200/70 text-[11px] text-slate-600">
                            <span className="text-slate-400 mr-1.5">แสดงในแบบ 8500:</span>
                            <span className="font-doc text-slate-800">- {form8500PreviewLine}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-md px-4 py-3">
                <div className="text-xs text-slate-600">
                  ตัวอักษร:{' '}
                  <strong className="text-slate-900">({toThaiBahtText(totalAmount)})</strong>
                </div>
                <div className="text-sm font-bold text-[#0F294A] font-mono tabular-nums">
                  รวมจำนวนเงินทั้งสิ้น {formatCurrency(totalAmount)} บาท
                </div>
              </div>
            </section>

            {/* Section 3: Signatories & Receipt */}
            <section className="p-6 space-y-4">
              <h2 className="text-sm font-semibold text-slate-900">
                3. ผู้ตรวจ ผู้อนุมัติ และช่องทางรับเงิน (แสดงบนใบสัญญา)
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    ชื่อ-ยศ ผู้ตรวจ (เจ้าหน้าที่การเงิน)
                  </label>
                  <BorrowerCombobox
                    value={financeReviewerName}
                    onChange={setFinanceReviewerName}
                    placeholder="ค้นหาชื่อผู้ตรวจ..."
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    ตำแหน่งผู้ตรวจ
                  </label>
                  <input
                    type="text"
                    value={financeReviewerPosition}
                    onChange={(e) => setFinanceReviewerPosition(e.target.value)}
                    maxLength={160}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    ชื่อ-ยศ ผู้อนุมัติ
                  </label>
                  <BorrowerCombobox
                    value={approverName}
                    onChange={setApproverName}
                    placeholder="ค้นหาชื่อผู้อนุมัติ..."
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    ตำแหน่งผู้อนุมัติ (บรรทัดที่ 1)
                  </label>
                  <input
                    type="text"
                    value={approverPosition1}
                    onChange={(e) => setApproverPosition1(e.target.value)}
                    maxLength={160}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    ตำแหน่งผู้อนุมัติ (บรรทัดที่ 2)
                  </label>
                  <input
                    type="text"
                    value={approverPosition2}
                    onChange={(e) => setApproverPosition2(e.target.value)}
                    maxLength={160}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A]"
                  />
                </div>
              </div>

              <div className="max-w-md">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  ช่องทางรับเงิน (แสดงในใบรับเงิน)
                </label>
                <input
                  type="text"
                  value={disbursementRefNo}
                  onChange={(e) => setDisbursementRefNo(e.target.value)}
                  maxLength={80}
                  placeholder="เช่น KTB Corp."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A]"
                />
              </div>
            </section>
          </div>

          <div className="no-print flex flex-wrap items-center justify-end gap-3 pt-1">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                disabled={savingMode !== null}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer whitespace-nowrap"
              >
                ยกเลิก
              </button>
            )}
            <button
              type="submit"
              disabled={savingMode !== null}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {savingMode === 'save' ? 'กำลังบันทึก...' : isEditing ? 'บันทึกการแก้ไข' : 'บันทึกสัญญา'}
            </button>
            <button
              type="button"
              onClick={() => void handleSaveAction(true)}
              disabled={savingMode !== null}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#0F294A] hover:bg-[#173B69] rounded-md cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <Printer className="w-4 h-4" />
              {savingMode === 'print' ? 'กำลังบันทึก...' : 'บันทึกและเปิดหน้าพิมพ์ แบบ 8500'}
            </button>
          </div>
        </>
      )}
      {showProjectManager && (
        <ProjectManagerModal
          projects={projectOptions}
          onSaveProjects={handleSaveProjectOptions}
          onClose={() => setShowProjectManager(false)}
        />
      )}
    </form>
  );
}
