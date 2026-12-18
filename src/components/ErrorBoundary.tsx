import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'เกิดข้อผิดพลาดที่ไม่คาดคิดในการเชื่อมต่อระบบ',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      let displayDetail = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed && parsed.error) {
          displayDetail = `${parsed.error} (${parsed.operationType ?? 'operation'}: ${parsed.path ?? '-'})`;
        }
      } catch {
        // plain string message
      }

      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-slate-200 rounded-lg p-6">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-md bg-red-50 text-red-700 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-semibold text-slate-900">
                  ไม่สามารถดำเนินการได้ในขณะนี้
                </h2>
                <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                  ระบบตรวจพบข้อผิดพลาดในการเข้าถึงข้อมูลหรือสิทธิ์การใช้งาน กรุณารีเฟรชหน้าจอหรือตรวจสอบสิทธิ์ผู้ใช้งานของคุณ
                </p>
                <div className="mt-3 p-3 bg-slate-50 border border-slate-200 rounded text-xs font-mono text-slate-700 break-words">
                  {displayDetail}
                </div>
                <button
                  type="button"
                  onClick={this.handleReset}
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#0F294A] rounded-md hover:bg-[#173B69] transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  โหลดหน้าใหม่
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
