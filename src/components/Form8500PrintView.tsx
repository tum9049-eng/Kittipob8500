import { Fragment, useEffect, useState } from 'react';
import { ArrowLeft, Edit3, Printer, SlidersHorizontal } from 'lucide-react';
import type { LoanContract8500 } from '../types/loan';
import {
  formatDueDateSlash,
  formatExpenseLineFor8500,
  formatOfficialBaht,
  formatSignatureDate,
  splitThaiRankAndName,
  toThaiBahtText,
  toThaiDigits,
} from '../utils/thaiFormat';
import { BorrowerCombobox } from './BorrowerCombobox';

interface Form8500PrintViewProps {
  loan: LoanContract8500;
  onBack?: () => void;
  onEdit?: () => void;
}

export function Form8500PrintView({ loan, onBack, onEdit }: Form8500PrintViewProps) {
  const [useThaiDigits, setUseThaiDigits] = useState(true);
  const [showPrintConfig, setShowPrintConfig] = useState(false);
  const [leaveBlankSeq, setLeaveBlankSeq] = useState(!loan.contractNo.trim());
  const [includeDayInSignDate, setIncludeDayInSignDate] = useState(false);

  const [financeNameInput, setFinanceNameInput] = useState(loan.financeReviewerName || '');
  const [financePositionInput, setFinancePositionInput] = useState(
    loan.financeReviewerPosition ??
      (loan.borrowerDepartment ? `เจ้าหน้าที่การเงิน ${loan.borrowerDepartment}` : 'เจ้าหน้าที่การเงิน')
  );
  const [approverNameInput, setApproverNameInput] = useState(loan.approverName || '');
  const [approverPositionLine1, setApproverPositionLine1] = useState(
    loan.approverPosition1 ??
      (loan.agencyHeadTitle ? `รอง ${loan.agencyHeadTitle} ปฏิบัติราชการแทน` : '')
  );
  const [approverPositionLine2, setApproverPositionLine2] = useState(
    loan.approverPosition2 ?? (loan.agencyHeadTitle || '')
  );
  const [paymentChannel, setPaymentChannel] = useState(
    loan.disbursementRefNo || 'KTB Corp.'
  );

  // Sync if the loan prop updates (e.g., live preview while typing in form)
  useEffect(() => {
    setFinanceNameInput(loan.financeReviewerName || '');
    setFinancePositionInput(
      loan.financeReviewerPosition ??
        (loan.borrowerDepartment ? `เจ้าหน้าที่การเงิน ${loan.borrowerDepartment}` : 'เจ้าหน้าที่การเงิน')
    );
    setApproverNameInput(loan.approverName || '');
    setApproverPositionLine1(
      loan.approverPosition1 ??
        (loan.agencyHeadTitle ? `รอง ${loan.agencyHeadTitle} ปฏิบัติราชการแทน` : '')
    );
    setApproverPositionLine2(loan.approverPosition2 ?? (loan.agencyHeadTitle || ''));
    setPaymentChannel(loan.disbursementRefNo || 'KTB Corp.');
    setLeaveBlankSeq(!loan.contractNo.trim());
  }, [loan]);

  const daysLimit = loan.loanType === 'official_travel' ? 15 : 30;
  const limitConditionText =
    loan.loanType === 'official_travel'
      ? 'นับแต่วันที่กลับมาถึง'
      : 'นับตั้งแต่วันที่ได้รับเงินนี้';

  const td = (val: string | number) => toThaiDigits(val, useThaiDigits);
  const bahtText = toThaiBahtText(loan.totalAmount);
  const formattedTotal = formatOfficialBaht(loan.totalAmount, useThaiDigits);

  const borrowerSplit = splitThaiRankAndName(loan.borrowerName);
  const financeSplit = splitThaiRankAndName(financeNameInput);
  const approverSplit = splitThaiRankAndName(approverNameInput);

  const contractNoDisplay =
    leaveBlankSeq || !loan.contractNo.trim()
      ? `        / ${td(loan.fiscalYear)}`
      : td(loan.contractNo);

  const dueDateDisplay = formatDueDateSlash(loan.dueDate, loan.fiscalYear, useThaiDigits);

  const borrowerDateText = formatSignatureDate(
    loan.neededDate,
    useThaiDigits,
    includeDayInSignDate
  );
  const financeDateText = formatSignatureDate(
    loan.financeVerifiedDate || loan.neededDate,
    useThaiDigits,
    includeDayInSignDate
  );
  const approverDateText = formatSignatureDate(
    loan.approvedDate || loan.neededDate,
    useThaiDigits,
    includeDayInSignDate
  );
  const receiptDateText = formatSignatureDate(
    loan.disbursedDate || loan.neededDate,
    useThaiDigits,
    includeDayInSignDate
  );

  return (
    <div className="space-y-4">
      {/* Compact Print Toolbar (Hidden on Print) */}
      <div className="no-print bg-white border border-slate-200 rounded-lg p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                รายการสัญญา
              </button>
            )}
            <h3 className="text-sm font-semibold text-slate-900">
              ตัวอย่างสัญญาการยืมเงิน (แบบ 8500)
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-md border border-slate-200">
              <button
                type="button"
                onClick={() => setUseThaiDigits(true)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  useThaiDigits ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                เลขไทย
              </button>
              <button
                type="button"
                onClick={() => setUseThaiDigits(false)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  !useThaiDigits ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                เลขอารบิก
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowPrintConfig((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                showPrintConfig
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              ตั้งค่าการพิมพ์
            </button>

            {onEdit && (
              <button
                type="button"
                onClick={onEdit}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <Edit3 className="w-3.5 h-3.5" />
                แก้ไขข้อมูล
              </button>
            )}

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-[#0F294A] hover:bg-[#173B69] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              พิมพ์สัญญา (A4)
            </button>
          </div>
        </div>

        {showPrintConfig && (
          <div className="pt-4 border-t border-slate-200 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  ชื่อ-ยศ ผู้ตรวจ
                </label>
                <BorrowerCombobox
                  value={financeNameInput}
                  onChange={setFinanceNameInput}
                  placeholder="ค้นหาชื่อผู้ตรวจ..."
                  compact
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  ตำแหน่งผู้ตรวจ
                </label>
                <input
                  type="text"
                  value={financePositionInput}
                  onChange={(e) => setFinancePositionInput(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  ชื่อ-ยศ ผู้อนุมัติ
                </label>
                <BorrowerCombobox
                  value={approverNameInput}
                  onChange={setApproverNameInput}
                  placeholder="ค้นหาชื่อผู้อนุมัติ..."
                  compact
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  ตำแหน่งผู้อนุมัติ (บรรทัดที่ 1)
                </label>
                <input
                  type="text"
                  value={approverPositionLine1}
                  onChange={(e) => setApproverPositionLine1(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  ตำแหน่งผู้อนุมัติ (บรรทัดที่ 2)
                </label>
                <input
                  type="text"
                  value={approverPositionLine2}
                  onChange={(e) => setApproverPositionLine2(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  ช่องทางรับเงิน (ในใบรับเงิน)
                </label>
                <input
                  type="text"
                  value={paymentChannel}
                  onChange={(e) => setPaymentChannel(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
                />
              </div>

              <div className="md:col-span-2 flex flex-wrap items-end gap-5 pb-1 text-xs text-slate-700">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={leaveBlankSeq}
                    onChange={(e) => setLeaveBlankSeq(e.target.checked)}
                    className="rounded border-slate-300 text-[#0F294A]"
                  />
                  เว้นช่องเลขที่สัญญาไว้กรอกมือ (/ {td(loan.fiscalYear)})
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeDayInSignDate}
                    onChange={(e) => setIncludeDayInSignDate(e.target.checked)}
                    className="rounded border-slate-300 text-[#0F294A]"
                  />
                  แสดงวันที่ในช่องลงนาม
                </label>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* =====================================================================
          OFFICIAL A4 FORM 8500 SHEET (Exact 5-Box Government Border Layout)
          ===================================================================== */}
      <div className="print-only-sheet font-doc bg-white border border-slate-300 max-w-[820px] mx-auto p-6 sm:p-10 text-black text-[15px] leading-[1.65]">
        <div className="text-right font-bold text-[16px] leading-tight mb-1.5">
          แบบ {td('8500')}
        </div>
        <div className="border-[1.25px] border-black">
          {/* BOX 1: Header */}
          <div className="grid grid-cols-12 border-b-[1.25px] border-black">
            <div className="col-span-8 min-w-0 border-r-[1.25px] border-black px-3 py-2 flex flex-col justify-between min-h-[68px]">
              <div className="text-center font-bold text-[17px] tracking-wide">
                สัญญาการยืมเงิน
              </div>
              <div className="mt-1 flex items-baseline gap-4 min-w-0">
                <span className="font-bold shrink-0">ยื่นต่อ</span>
                <span className="min-w-0 break-words [overflow-wrap:anywhere]">{td(loan.agencyHeadTitle)}</span>
              </div>
            </div>
            <div className="col-span-4 min-w-0 px-3 py-2 flex flex-col justify-between text-[14px]">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-bold shrink-0">เลขที่</span>
                <span className="flex-1 text-center whitespace-pre">
                  {contractNoDisplay}
                </span>
              </div>
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <span className="font-bold shrink-0">วันครบกำหนด</span>
                <span className="flex-1 text-center tracking-wide">
                  {dueDateDisplay}
                </span>
              </div>
            </div>
          </div>

          {/* BOX 2: Borrower Identification */}
          <div className="border-b-[1.25px] border-black px-3 py-2.5 space-y-1">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-bold shrink-0">ข้าพเจ้า</span>
              <span className="inline-block min-w-[210px] sm:min-w-[260px] px-2 break-words [overflow-wrap:anywhere]">
                {td(loan.borrowerName)}
              </span>
              <span className="shrink-0">(ชื่อผู้ยืม)</span>
              <span className="font-bold shrink-0 ml-1">ตำแหน่ง</span>
              <span className="min-w-0 break-words [overflow-wrap:anywhere]">{td(loan.borrowerPosition)}</span>
            </div>
            <div className="flex flex-wrap items-baseline gap-x-6">
              <span className="font-bold shrink-0">สังกัด</span>
              <span className="min-w-0 break-words [overflow-wrap:anywhere]">{td(loan.borrowerDepartment)}</span>
            </div>
            <div className="flex items-baseline gap-x-3 pt-0.5 pb-1 min-w-0">
              <span className="font-bold shrink-0">เพื่อเป็นค่าใช้จ่าย</span>
              <span className="flex-1 min-w-0 border-b border-dotted border-black min-h-[20px] px-2 text-[14px] break-words [overflow-wrap:anywhere]">
                {loan.referenceDocNo && loan.referenceDocNo !== '-'
                  ? td(loan.referenceDocNo)
                  : ''}
              </span>
            </div>
          </div>

          {/* BOX 3: Expense Items & Total */}
          <div className="grid grid-cols-12 border-b-[1.25px] border-black">
            <div className="col-span-9 min-w-0 border-r-[1.25px] border-black px-3 pt-2.5 pb-1">
              <div className="font-normal whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                {td(loan.purpose)}
              </div>
            </div>
            <div className="col-span-3 min-w-0 px-3 pt-2.5 pb-1" />

            {loan.items.map((item, idx) => (
              <Fragment key={idx}>
                <div className="col-span-9 min-w-0 border-r-[1.25px] border-black px-3 py-0.5 leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                  - {formatExpenseLineFor8500(item, useThaiDigits)}
                </div>
                <div className="col-span-3 min-w-0 px-3 py-0.5 text-right tabular-nums leading-relaxed whitespace-nowrap">
                  {formatOfficialBaht(item.amount, useThaiDigits)} บาท
                </div>
              </Fragment>
            ))}

            <div className="col-span-9 min-w-0 border-r-[1.25px] border-black px-3 pt-16 pb-2.5 flex flex-wrap items-baseline justify-between gap-2">
              <div className="pl-12 sm:pl-20 min-w-0 break-words [overflow-wrap:anywhere]">
                <span className="font-bold">(ตัวอักษร)</span>{' '}
                <span>({bahtText})</span>
              </div>
              <div className="font-bold pr-1 shrink-0">รวมจำนวนเงินทั้งสิ้น</div>
            </div>
            <div className="col-span-3 min-w-0 px-3 pt-16 pb-2.5 flex items-end justify-end text-right">
              <span className="font-bold tabular-nums whitespace-nowrap border-b-[3px] border-double border-black pb-0.5">
                {formattedTotal} บาท
              </span>
            </div>
          </div>

          {/* BOX 4: Statutory Undertaking & Borrower Signature */}
          <div className="border-b-[1.25px] border-black px-3 py-2.5 space-y-3">
            <p className="indent-12 text-justify leading-[1.65]">
              ข้าพเจ้าสัญญาว่าจะปฏิบัติตามระเบียบของทางราชการ และจะนำใบสำคัญคู่จ่าย
              ที่ถูกต้องพร้อมทั้งเงินเหลือจ่าย (ถ้ามี) ส่งใช้ภายในกำหนดไว้ในระเบียบการเบิกจ่ายจากคลัง
              คือ ภายใน {td(daysLimit)} วัน {limitConditionText} ถ้าข้าพเจ้าไม่ส่งตามกำหนด
              ข้าพเจ้ายินยอมให้หักเงินเดือน ค่าจ้าง เบี้ยหวัด บำนาญ
              หรือเงินอื่นใดที่ข้าพเจ้าได้รับจากทางราชการชดใช้จำนวนเงินที่ยืมไปจนครบถ้วนได้ทันที
            </p>

            <div className="pt-1 pb-1 text-[15px]">
              <div className="grid grid-cols-12 items-baseline">
                <div className="col-span-2 font-bold">ลายมือชื่อ</div>
                <div className="col-span-5 flex items-baseline">
                  <span className="min-w-[54px]">{borrowerSplit.rank}</span>
                  <span className="flex-1" />
                </div>
                <div className="col-span-1 font-bold text-center">ผู้ยืม</div>
                <div className="col-span-1 font-bold text-right pr-2">วันที่</div>
                <div className="col-span-3 text-center">{borrowerDateText}</div>
              </div>
              <div className="grid grid-cols-12 mt-0.5">
                <div className="col-span-2" />
                <div className="col-span-5 text-center">
                  ( {td(borrowerSplit.parenName)} )
                </div>
                <div className="col-span-5" />
              </div>
              <div className="grid grid-cols-12 mt-0.5">
                <div className="col-span-1" />
                <div className="col-span-7 text-center">
                  {td(loan.borrowerPosition)}
                </div>
                <div className="col-span-4" />
              </div>
            </div>
          </div>

          {/* BOX 5: Finance Verification + Approver Authorization */}
          <div className="border-b-[1.25px] border-black px-3 py-2.5 space-y-5">
            <div className="space-y-3">
              <div>
                <div className="flex items-baseline gap-6">
                  <span className="font-bold">เสนอ</span>
                  <span>{td(loan.agencyHeadTitle)}</span>
                </div>
                <p className="indent-12 mt-0.5">
                  ข้าพเจ้า ได้ตรวจสอบแล้ว เห็นสมควรอนุมัติให้ยืมตามใบยืมฉบับนี้ได้ จำนวน{' '}
                  <span className="font-bold">{formattedTotal}</span> บาท ({bahtText})
                </p>
              </div>

              <div className="pt-2">
                <div className="grid grid-cols-12 items-baseline">
                  <div className="col-span-2 font-bold">ลงชื่อ</div>
                  <div className="col-span-5 flex items-baseline">
                    <span className="min-w-[54px]">{financeSplit.rank}</span>
                    <span className="flex-1" />
                  </div>
                  <div className="col-span-1 font-bold text-center">ผู้ตรวจ</div>
                  <div className="col-span-1 font-bold text-right pr-2">วันที่</div>
                  <div className="col-span-3 text-center">{financeDateText}</div>
                </div>
                <div className="grid grid-cols-12 mt-0.5">
                  <div className="col-span-2" />
                  <div className="col-span-5 text-center">
                    ({financeSplit.parenName ? ` ${td(financeSplit.parenName)} ` : '........................................'})
                  </div>
                  <div className="col-span-5" />
                </div>
                <div className="grid grid-cols-12 mt-0.5">
                  <div className="col-span-1" />
                  <div className="col-span-7 text-center">
                    {td(financePositionInput)}
                  </div>
                  <div className="col-span-4" />
                </div>
              </div>
            </div>

            <div className="space-y-3 pt-1">
              <div className="text-center font-bold text-[16px]">คำอนุมัติ</div>
              <p className="indent-12">
                อนุมัติให้ยืมตามเงื่อนไขข้างต้นได้ &nbsp;&nbsp;จำนวน{' '}
                <span className="font-bold">{formattedTotal}</span> บาท ({bahtText})
              </p>

              <div className="pt-2 pb-1">
                <div className="grid grid-cols-12 items-baseline">
                  <div className="col-span-2 font-bold whitespace-nowrap">ลงชื่อผู้อนุมัติ</div>
                  <div className="col-span-6 flex items-baseline pl-2">
                    <span className="min-w-[54px]">{approverSplit.rank}</span>
                    <span className="flex-1" />
                  </div>
                  <div className="col-span-1 font-bold text-right pr-2">วันที่</div>
                  <div className="col-span-3 text-center">{approverDateText}</div>
                </div>
                <div className="grid grid-cols-12 mt-0.5">
                  <div className="col-span-2" />
                  <div className="col-span-5 text-center">
                    ({approverSplit.parenName ? ` ${td(approverSplit.parenName)} ` : '........................................'})
                  </div>
                  <div className="col-span-5" />
                </div>
                {approverPositionLine1.trim() && (
                  <div className="grid grid-cols-12 mt-0.5">
                    <div className="col-span-1" />
                    <div className="col-span-7 text-center">
                      {td(approverPositionLine1)}
                    </div>
                    <div className="col-span-4" />
                  </div>
                )}
                {approverPositionLine2.trim() && (
                  <div className="grid grid-cols-12 mt-0.5">
                    <div className="col-span-1" />
                    <div className="col-span-7 text-center">
                      {td(approverPositionLine2)}
                    </div>
                    <div className="col-span-4" />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* BOX 6: Cash Receipt (ใบรับเงิน) */}
          <div className="px-3 py-2.5 space-y-3">
            <div className="text-center font-bold text-[16px]">ใบรับเงิน</div>
            <div className="space-y-0.5">
              <p className="indent-8">
                ข้าพเจ้า ได้รับเงินยืมเป็น &nbsp;&nbsp;จำนวน{' '}
                <span className="font-bold">{formattedTotal}</span> บาท ({bahtText})
              </p>
              <p>
                ผ่านระบบ &nbsp;{td(paymentChannel || 'KTB Corp.')} &nbsp;ไปเป็นการถูกต้องแล้ว
              </p>
            </div>

            <div className="pt-8 pb-2">
              <div className="grid grid-cols-12 items-baseline">
                <div className="col-span-1 font-bold">ลงชื่อ</div>
                <div className="col-span-4 pl-2">{borrowerSplit.rank}</div>
                <div className="col-span-3 font-bold text-center">ผู้รับเงิน</div>
                <div className="col-span-1 font-bold text-right pr-2">วันที่</div>
                <div className="col-span-3 text-center">{receiptDateText}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
