import type { User } from 'firebase/auth';
import {
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  BLUEPRINT_LIMITS,
  type ExpenseItem,
  type FundingSource,
  type LoanContract8500,
  type LoanType,
  type UserProfile,
  type UserRole,
} from '../types/loan';
import {
  clampString,
  getCurrentFiscalYearBE,
  sanitizeExpenseItems,
} from '../utils/thaiFormat';
import {
  DEFAULT_PROJECT_OPTIONS,
  PROJECT_LIST_LIMITS,
} from '../data/projectDirectory';

const BOOTSTRAPPED_ADMIN_EMAIL = 'tumplong1@gmail.com';

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }

    const initialRole: UserRole =
      user.email === BOOTSTRAPPED_ADMIN_EMAIL && user.emailVerified ? 'admin' : 'borrower';

    const newProfilePayload = {
      uid: user.uid,
      displayName: clampString(
        user.displayName || user.email?.split('@')[0] || 'เจ้าหน้าที่',
        BLUEPRINT_LIMITS.displayNameMax
      ),
      email: clampString(user.email || 'user@agency.go.th', BLUEPRINT_LIMITS.emailMax),
      position: 'เจ้าหน้าที่ธุรการ กอ.รมน.จังหวัด ส.ห.',
      department: 'กอ.รมน.จังหวัด ส.ห.',
      phone: '',
      role: initialRole,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(ref, newProfilePayload);
    const createdSnap = await getDoc(ref);
    return (
      (createdSnap.data() as UserProfile) ??
      ({ ...newProfilePayload, createdAt: null, updatedAt: null } as UserProfile)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface LoanFormInput {
  contractNo: string;
  fiscalYear: string;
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
  financeReviewerName: string;
  financeReviewerPosition: string;
  financeVerifiedDate: string;
  approverName: string;
  approverPosition1: string;
  approverPosition2: string;
  approvedDate: string;
  disbursedDate: string;
  disbursementRefNo: string;
}

export async function saveNewLoanContract(
  input: LoanFormInput,
  actor: UserProfile
): Promise<string> {
  const loanId = makeSafeId('loan8500');
  const path = `loans/${loanId}`;

  const cleanItems = sanitizeExpenseItems(input.items);
  if (cleanItems.length === 0) {
    throw new Error('กรุณาระบุรายการค่าใช้จ่ายอย่างน้อย 1 รายการ');
  }
  const totalAmount =
    Math.round(cleanItems.reduce((sum, item) => sum + item.amount, 0) * 100) / 100;
  if (totalAmount <= 0 || totalAmount > BLUEPRINT_LIMITS.maxAmount) {
    throw new Error('ยอดเงินขอยืมต้องมากกว่า 0 บาท และไม่เกิน 10,000,000 บาท');
  }

  const payload = {
    contractNo: clampString(input.contractNo, BLUEPRINT_LIMITS.contractNoMax),
    fiscalYear: BLUEPRINT_LIMITS.fiscalYearPattern.test(input.fiscalYear)
      ? input.fiscalYear
      : getCurrentFiscalYearBE(),
    ownerId: actor.uid,
    borrowerName: clampString(input.borrowerName, BLUEPRINT_LIMITS.displayNameMax),
    borrowerPosition: clampString(input.borrowerPosition, BLUEPRINT_LIMITS.positionMax),
    borrowerDepartment: clampString(input.borrowerDepartment, BLUEPRINT_LIMITS.departmentMax),
    agencyHeadTitle: clampString(input.agencyHeadTitle, BLUEPRINT_LIMITS.agencyHeadTitleMax),
    loanType: input.loanType,
    fundingSource: input.fundingSource,
    referenceDocNo: clampString(input.referenceDocNo, 160),
    purpose: clampString(input.purpose, BLUEPRINT_LIMITS.purposeMax),
    activityStartDate: input.activityStartDate || '',
    activityEndDate: input.activityEndDate || '',
    neededDate: input.neededDate || '',
    dueDate: input.dueDate || '',
    items: cleanItems,
    totalAmount,
    status: 'draft',
    statusRemark: '',
    financeReviewerName: clampString(input.financeReviewerName, BLUEPRINT_LIMITS.displayNameMax),
    financeReviewerPosition: clampString(input.financeReviewerPosition, 160),
    financeVerifiedDate: input.financeVerifiedDate || '',
    approverName: clampString(input.approverName, BLUEPRINT_LIMITS.displayNameMax),
    approverPosition1: clampString(input.approverPosition1, 160),
    approverPosition2: clampString(input.approverPosition2, 160),
    approvedDate: input.approvedDate || '',
    disbursedDate: input.disbursedDate || '',
    disbursementRefNo: clampString(input.disbursementRefNo, BLUEPRINT_LIMITS.refNoMax),
    settlementReceiptAmount: 0,
    settlementCashReturn: 0,
    settlementRefNo: '',
    settlementNote: '',
    settledDate: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'loans', loanId), payload);
    return loanId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateLoanContract(
  existingLoan: LoanContract8500,
  input: LoanFormInput
): Promise<void> {
  const path = `loans/${existingLoan.id}`;

  const cleanItems = sanitizeExpenseItems(input.items);
  if (cleanItems.length === 0) {
    throw new Error('กรุณาระบุรายการค่าใช้จ่ายอย่างน้อย 1 รายการ');
  }
  const totalAmount =
    Math.round(cleanItems.reduce((sum, item) => sum + item.amount, 0) * 100) / 100;
  if (totalAmount <= 0 || totalAmount > BLUEPRINT_LIMITS.maxAmount) {
    throw new Error('ยอดเงินขอยืมต้องมากกว่า 0 บาท และไม่เกิน 10,000,000 บาท');
  }

  try {
    await updateDoc(doc(db, 'loans', existingLoan.id), {
      contractNo: clampString(input.contractNo, BLUEPRINT_LIMITS.contractNoMax),
      fiscalYear: BLUEPRINT_LIMITS.fiscalYearPattern.test(input.fiscalYear)
        ? input.fiscalYear
        : existingLoan.fiscalYear,
      borrowerName: clampString(input.borrowerName, BLUEPRINT_LIMITS.displayNameMax),
      borrowerPosition: clampString(input.borrowerPosition, BLUEPRINT_LIMITS.positionMax),
      borrowerDepartment: clampString(input.borrowerDepartment, BLUEPRINT_LIMITS.departmentMax),
      agencyHeadTitle: clampString(input.agencyHeadTitle, BLUEPRINT_LIMITS.agencyHeadTitleMax),
      loanType: input.loanType,
      fundingSource: input.fundingSource,
      referenceDocNo: clampString(input.referenceDocNo, 160),
      purpose: clampString(input.purpose, BLUEPRINT_LIMITS.purposeMax),
      activityStartDate: input.activityStartDate || '',
      activityEndDate: input.activityEndDate || '',
      neededDate: input.neededDate || '',
      dueDate: input.dueDate || '',
      items: cleanItems,
      totalAmount,
      financeReviewerName: clampString(input.financeReviewerName, BLUEPRINT_LIMITS.displayNameMax),
      financeReviewerPosition: clampString(input.financeReviewerPosition, 160),
      financeVerifiedDate: input.financeVerifiedDate || '',
      approverName: clampString(input.approverName, BLUEPRINT_LIMITS.displayNameMax),
      approverPosition1: clampString(input.approverPosition1, 160),
      approverPosition2: clampString(input.approverPosition2, 160),
      approvedDate: input.approvedDate || '',
      disbursedDate: input.disbursedDate || '',
      disbursementRefNo: clampString(input.disbursementRefNo, BLUEPRINT_LIMITS.refNoMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteLoanContract(loanId: string): Promise<void> {
  const path = `loans/${loanId}`;
  try {
    await deleteDoc(doc(db, 'loans', loanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadUserProjects(uid: string): Promise<string[]> {
  const path = `projectLists/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'projectLists', uid));
    if (!snap.exists()) {
      return [...DEFAULT_PROJECT_OPTIONS];
    }
    const data = snap.data() as { projects?: unknown };
    if (!Array.isArray(data.projects)) {
      return [...DEFAULT_PROJECT_OPTIONS];
    }
    return data.projects
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .map((item) => clampString(item, PROJECT_LIST_LIMITS.projectNameMax))
      .slice(0, PROJECT_LIST_LIMITS.maxProjects);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProjects(uid: string, projects: string[]): Promise<string[]> {
  const path = `projectLists/${uid}`;
  const seen = new Set<string>();
  const sanitized: string[] = [];

  for (const raw of projects) {
    const clean = clampString(raw, PROJECT_LIST_LIMITS.projectNameMax);
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    sanitized.push(clean);
    if (sanitized.length >= PROJECT_LIST_LIMITS.maxProjects) break;
  }

  try {
    await setDoc(doc(db, 'projectLists', uid), {
      ownerId: uid,
      projects: sanitized,
      updatedAt: serverTimestamp(),
    });
    return sanitized;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
