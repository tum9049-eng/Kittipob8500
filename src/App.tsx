import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import {
  CheckCircle2,
  Edit3,
  FilePlus2,
  LogOut,
  Printer,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase';
import type { LoanContract8500, UserProfile } from './types/loan';
import {
  deleteLoanContract,
  ensureUserProfile,
  loadUserProjects,
  saveNewLoanContract,
  saveUserProjects,
  updateLoanContract,
  type LoanFormInput,
} from './services/loanService';
import { DEFAULT_PROJECT_OPTIONS } from './data/projectDirectory';
import { LoginScreen } from './components/LoginScreen';
import { LoanForm8500 } from './components/LoanForm8500';
import { Form8500PrintView } from './components/Form8500PrintView';
import { formatCurrency, formatThaiDate } from './utils/thaiFormat';

type ViewMode = 'form' | 'list' | 'print';

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  const [loans, setLoans] = useState<LoanContract8500[]>([]);
  const [loansLoading, setLoansLoading] = useState(true);
  const [projectOptions, setProjectOptions] = useState<string[]>([...DEFAULT_PROJECT_OPTIONS]);

  const [viewMode, setViewMode] = useState<ViewMode>('form');
  const [activeLoanId, setActiveLoanId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  if (fatalError) {
    throw fatalError;
  }

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthError(null);
      if (firebaseUser) {
        try {
          const [loadedProfile, loadedProjects] = await Promise.all([
            ensureUserProfile(firebaseUser),
            loadUserProjects(firebaseUser.uid),
          ]);
          setProfile(loadedProfile);
          setProjectOptions(loadedProjects);
        } catch (err) {
          setFatalError(err instanceof Error ? err : new Error(String(err)));
        }
      } else {
        setProfile(null);
        setLoans([]);
        setProjectOptions([...DEFAULT_PROJECT_OPTIONS]);
        setActiveLoanId(null);
        setViewMode('form');
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const uid = profile?.uid;
  const role = profile?.role;
  useEffect(() => {
    if (!authReady || !uid || !role) return;

    setLoansLoading(true);
    const loansRef = collection(db, 'loans');
    const q =
      role === 'admin'
        ? query(loansRef, limit(100))
        : query(loansRef, where('ownerId', '==', uid), limit(100));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const rows: LoanContract8500[] = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...(docSnap.data() as Omit<LoanContract8500, 'id'>),
        }));
        rows.sort((a, b) => {
          const ta = a.updatedAt?.toMillis?.() ?? 0;
          const tb = b.updatedAt?.toMillis?.() ?? 0;
          return tb - ta;
        });
        setLoans(rows);
        setLoansLoading(false);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'loans');
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    );

    return unsubscribe;
  }, [authReady, uid, role]);

  const activeLoan = useMemo(
    () => (activeLoanId ? loans.find((l) => l.id === activeLoanId) ?? null : null),
    [loans, activeLoanId]
  );

  const filteredLoans = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return loans;
    return loans.filter((loan) =>
      [loan.contractNo, loan.borrowerName, loan.borrowerDepartment, loan.purpose]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [loans, searchTerm]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่อีกครั้ง');
      }
    }
  };

  const handleStartCreate = () => {
    setActiveLoanId(null);
    setViewMode('form');
  };

  const handleEditLoan = (loan: LoanContract8500) => {
    setActiveLoanId(loan.id);
    setViewMode('form');
  };

  const handlePrintLoan = (loan: LoanContract8500) => {
    setActiveLoanId(loan.id);
    setViewMode('print');
  };

  const handleSaveForm = async (input: LoanFormInput, openPrintAfter: boolean) => {
    if (!profile) return;

    if (activeLoan) {
      await updateLoanContract(activeLoan, input);
      setToast('บันทึกการแก้ไขสัญญา แบบ 8500 เรียบร้อยแล้ว');
      if (openPrintAfter) {
        setViewMode('print');
      } else {
        setViewMode('list');
      }
    } else {
      const newId = await saveNewLoanContract(input, profile);
      setActiveLoanId(newId);
      setToast('บันทึกสัญญาการยืมเงิน แบบ 8500 เรียบร้อยแล้ว');
      if (openPrintAfter) {
        setViewMode('print');
      } else {
        setViewMode('list');
      }
    }
  };

  const handleDelete = async (loanId: string) => {
    await deleteLoanContract(loanId);
    setConfirmDeleteId(null);
    if (activeLoanId === loanId) {
      setActiveLoanId(null);
    }
    setToast('ลบรายการสัญญาเรียบร้อยแล้ว');
  };

  const handleUpdateProjectOptions = async (nextProjects: string[]) => {
    if (!profile) return;
    const saved = await saveUserProjects(profile.uid, nextProjects);
    setProjectOptions(saved);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="w-7 h-7 border-2 border-[#0F294A] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-slate-500">กำลังโหลดแบบฟอร์มสัญญา แบบ 8500...</p>
        </div>
      </div>
    );
  }

  if (!user || !profile) {
    return <LoginScreen onSignIn={handleSignIn} error={authError} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Clean 3-Zone Top Bar */}
      <header className="no-print sticky top-0 z-20 bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            สัญญาการยืมเงิน แบบ 8500
          </button>

          <nav className="flex items-center gap-6 text-sm font-medium">
            <button
              type="button"
              onClick={handleStartCreate}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'form' && !activeLoanId
                  ? 'text-[#0F294A] font-semibold border-b-2 border-[#0F294A]'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              แบบฟอร์มยืมเงิน
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('list');
                setConfirmDeleteId(null);
              }}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'list'
                  ? 'text-[#0F294A] font-semibold border-b-2 border-[#0F294A]'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              รายการที่บันทึก ({loans.length})
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleStartCreate}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F294A] hover:bg-[#173B69] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <FilePlus2 className="w-4 h-4" />
              สร้างใหม่
            </button>
            <button
              type="button"
              onClick={() => void signOut(auth)}
              aria-label="ออกจากระบบ"
              title="ออกจากระบบ"
              className="p-2 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Toast Feedback */}
      {toast && (
        <div className="no-print max-w-5xl w-full mx-auto px-4 sm:px-6 pt-4">
          <div className="bg-emerald-50 border border-emerald-200 rounded-md px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-emerald-900">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{toast}</span>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="ปิดการแจ้งเตือน"
              className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {viewMode === 'form' ? (
          <LoanForm8500
            key={activeLoan ? activeLoan.id : 'new'}
            profile={profile}
            existingLoan={activeLoan}
            projectOptions={projectOptions}
            onUpdateProjectOptions={handleUpdateProjectOptions}
            onSave={handleSaveForm}
            onCancel={loans.length > 0 ? () => setViewMode('list') : undefined}
          />
        ) : viewMode === 'print' && activeLoan ? (
          <div className="max-w-5xl mx-auto">
            <Form8500PrintView
              loan={activeLoan}
              onBack={() => setViewMode('list')}
              onEdit={() => setViewMode('form')}
            />
          </div>
        ) : (
          <div className="max-w-5xl mx-auto space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-lg font-bold text-slate-900">รายการสัญญาการยืมเงินที่บันทึกไว้</h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  คลิกแก้ไขเพื่อปรับข้อมูล หรือกดพิมพ์เพื่อออกเอกสารสัญญา แบบ 8500 ขนาด A4
                </p>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="ค้นหาชื่อผู้ยืม เลขที่ หรือโครงการ..."
                  className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A]"
                />
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              {loansLoading ? (
                <div className="p-6 space-y-3">
                  {[1, 2, 3].map((k) => (
                    <div key={k} className="h-11 bg-slate-100 rounded animate-pulse" />
                  ))}
                </div>
              ) : filteredLoans.length === 0 ? (
                <div className="py-14 px-6 text-center">
                  <p className="text-sm font-semibold text-slate-900">
                    {loans.length === 0
                      ? 'ยังไม่มีสัญญาที่บันทึกไว้'
                      : 'ไม่พบรายการที่ตรงกับคำค้นหา'}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {loans.length === 0
                      ? 'เริ่มกรอกแบบฟอร์มสัญญาการยืมเงิน แบบ 8500 ฉบับแรกได้เลย'
                      : 'ลองค้นหาด้วยคำอื่น หรือสร้างสัญญาใหม่'}
                  </p>
                  <button
                    type="button"
                    onClick={handleStartCreate}
                    className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F294A] hover:bg-[#173B69] rounded-md cursor-pointer whitespace-nowrap"
                  >
                    <FilePlus2 className="w-4 h-4" />
                    สร้างสัญญา แบบ 8500
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                        <th className="py-3 pl-5 pr-3 whitespace-nowrap">เลขที่ / ปีงบ</th>
                        <th className="py-3 px-3">ผู้ยืม</th>
                        <th className="py-3 px-3">รายละเอียด / โครงการ</th>
                        <th className="py-3 px-3 text-right whitespace-nowrap">จำนวนเงิน (บาท)</th>
                        <th className="py-3 px-3 whitespace-nowrap">วันครบกำหนด</th>
                        <th className="py-3 pl-3 pr-5 text-right whitespace-nowrap">จัดการ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-sm">
                      {filteredLoans.map((loan) => (
                        <tr key={loan.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3.5 pl-5 pr-3 align-top whitespace-nowrap font-mono text-xs text-slate-800">
                            {loan.contractNo || `/ ${loan.fiscalYear}`}
                          </td>
                          <td className="py-3.5 px-3 align-top whitespace-nowrap">
                            <div className="text-xs font-semibold text-slate-900">
                              {loan.borrowerName}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {loan.borrowerDepartment || '—'}
                            </div>
                          </td>
                          <td className="py-3.5 px-3 align-top max-w-sm">
                            <div className="text-xs text-slate-900 line-clamp-2">
                              {loan.purpose}
                            </div>
                          </td>
                          <td className="py-3.5 px-3 align-top text-right font-mono tabular-nums text-xs font-semibold text-slate-900 whitespace-nowrap">
                            {formatCurrency(loan.totalAmount)}
                          </td>
                          <td className="py-3.5 px-3 align-top text-xs text-slate-600 whitespace-nowrap tabular-nums">
                            {loan.dueDate ? formatThaiDate(loan.dueDate) : '—'}
                          </td>
                          <td className="py-3.5 pl-3 pr-5 align-top text-right whitespace-nowrap">
                            {confirmDeleteId === loan.id ? (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => void handleDelete(loan.id)}
                                  className="px-2.5 py-1 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded cursor-pointer"
                                >
                                  ยืนยันลบ
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2 py-1 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                                >
                                  ยกเลิก
                                </button>
                              </div>
                            ) : (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleEditLoan(loan)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  แก้ไข
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handlePrintLoan(loan)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-[#0F294A] hover:bg-[#173B69] rounded-md cursor-pointer"
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                  พิมพ์
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(loan.id)}
                                  aria-label="ลบสัญญา"
                                  className="p-1.5 text-slate-400 hover:text-red-600 rounded-md cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
