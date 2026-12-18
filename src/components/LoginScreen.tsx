import { useState } from 'react';
import { Building2, Edit3, FileSpreadsheet, Printer, Search } from 'lucide-react';

interface LoginScreenProps {
  onSignIn: () => Promise<void>;
  error: string | null;
}

export function LoginScreen({ onSignIn, error }: LoginScreenProps) {
  const [signingIn, setSigningIn] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const handleClick = async () => {
    setSigningIn(true);
    try {
      await onSignIn();
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="w-full bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <div className="w-8 h-8 rounded bg-[#0F294A] text-white flex items-center justify-center font-semibold text-sm font-mono">
              8500
            </div>
            <span className="text-base font-bold tracking-tight text-slate-900">
              สัญญาการยืมเงิน แบบ 8500
            </span>
          </div>
          <div className="hidden md:flex items-center gap-4 text-xs text-slate-500 whitespace-nowrap">
            <span>แบบฟอร์มจัดทำและพิมพ์สัญญาการยืมเงินราชการ</span>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center">
        <div className="max-w-7xl mx-auto w-full px-6 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between bg-white border border-slate-200 rounded-lg p-8 lg:p-10">
              <div>
                <p className="text-xs font-medium text-[#9A742B] tracking-wide">
                  แบบฟอร์มสัญญาการยืมเงินราชการ
                </p>
                <h1 className="mt-3 text-3xl lg:text-4xl font-bold text-slate-900 tracking-tight leading-tight [text-wrap:balance]">
                  จัดทำ แก้ไข และพิมพ์สัญญา แบบ 8500 ได้ทันที
                </h1>
                <p className="mt-4 text-sm lg:text-base text-slate-600 leading-relaxed">
                  กรอกข้อมูลสัญญาการยืมเงินแบบรวดเร็ว ค้นหาและเลือกชื่อผู้ยืมจากบัญชีรายชื่อ
                  แปลงจำนวนเงินเป็นตัวอักษรไทยและเลขไทยอัตโนมัติ พร้อมบันทึกแก้ไขและสั่งพิมพ์ขนาด A4
                </p>

                <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5 pt-6 border-t border-slate-200">
                  <div className="flex items-start gap-3">
                    <Search className="w-5 h-5 text-[#0F294A] shrink-0 mt-0.5" />
                    <div>
                      <h2 className="text-sm font-semibold text-slate-900">ค้นหารายชื่อผู้ยืม</h2>
                      <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                        ดรอปดาวน์ค้นหาชื่อบุคลากร พร้อมแยกยศลงบรรทัดลายมือชื่ออัตโนมัติ
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <FileSpreadsheet className="w-5 h-5 text-[#0F294A] shrink-0 mt-0.5" />
                    <div>
                      <h2 className="text-sm font-semibold text-slate-900">แบบฟอร์มกระชับ ใช้งานง่าย</h2>
                      <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                        รวมยอดเงินและคำอ่านภาษาไทยอัตโนมัติ ไม่มีขั้นตอนยุ่งยาก
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Edit3 className="w-5 h-5 text-[#0F294A] shrink-0 mt-0.5" />
                    <div>
                      <h2 className="text-sm font-semibold text-slate-900">บันทึกและแก้ไขได้ตลอด</h2>
                      <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                        จัดเก็บสัญญาที่ทำไว้ สามารถกลับมาเปิดแก้ไขหรือลบได้ทุกเมื่อ
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Printer className="w-5 h-5 text-[#0F294A] shrink-0 mt-0.5" />
                    <div>
                      <h2 className="text-sm font-semibold text-slate-900">พิมพ์ A4 ตามแบบมาตรฐาน</h2>
                      <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                        จัดกรอบตาราง เลขไทย และส่วนใบรับเงินพร้อมพิมพ์ลงนามทันที
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-200">
                {error && (
                  <div className="mb-4 p-3 rounded border border-red-200 bg-red-50 text-xs text-red-700">
                    {error}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleClick}
                  disabled={signingIn}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-6 py-3 bg-[#0F294A] hover:bg-[#173B69] disabled:opacity-60 text-white text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="currentColor"
                      d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.38-1.56 4.04-5.27 4.04-3.17 0-5.76-2.63-5.76-5.87s2.59-5.87 5.76-5.87c1.81 0 3.01.77 3.7 1.43l2.52-2.44C16.77 3.86 14.68 3 12.17 3 7.1 3 3 7.1 3 12.25s4.1 9.25 9.17 9.25c5.29 0 8.8-3.72 8.8-8.95 0-.6-.06-1.06-.15-1.45z"
                    />
                  </svg>
                  {signingIn ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบด้วยบัญชี Google'}
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 relative rounded-lg overflow-hidden border border-slate-200 bg-[#0F294A] min-h-[320px]">
              {!imgFailed ? (
                <img
                  src="/src/assets/images/ministry_hall_architecture_1797387486849.jpg"
                  alt="โถงอาคารสำนักงานราชการไทยร่วมสมัย"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full lg:h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-10 text-white/90 bg-gradient-to-br from-[#0F294A] to-[#1E3A5F]">
                  <Building2 className="w-14 h-14 mb-4 opacity-80" />
                  <p className="text-lg font-semibold">สัญญาการยืมเงิน แบบ 8500</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
