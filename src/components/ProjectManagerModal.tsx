import { useState } from 'react';
import { Check, Pencil, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { DEFAULT_PROJECT_OPTIONS, PROJECT_LIST_LIMITS } from '../data/projectDirectory';

export interface ProjectListChangeMeta {
  renamedFrom?: string;
  renamedTo?: string;
  deletedName?: string;
}

interface ProjectManagerModalProps {
  projects: string[];
  onSaveProjects: (nextProjects: string[], meta?: ProjectListChangeMeta) => Promise<void>;
  onClose: () => void;
}

export function ProjectManagerModal({
  projects,
  onSaveProjects,
  onClose,
}: ProjectManagerModalProps) {
  const [newProjectName, setNewProjectName] = useState('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingValue, setEditingValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const commit = async (nextProjects: string[], meta?: ProjectListChangeMeta) => {
    setBusy(true);
    setError(null);
    try {
      await onSaveProjects(nextProjects, meta);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถบันทึกรายชื่อโครงการได้');
    } finally {
      setBusy(false);
    }
  };

  const handleAdd = async () => {
    const clean = newProjectName.trim().slice(0, PROJECT_LIST_LIMITS.projectNameMax);
    if (!clean) {
      setError('กรุณากรอกชื่อโครงการที่ต้องการเพิ่ม');
      return;
    }
    if (projects.length >= PROJECT_LIST_LIMITS.maxProjects) {
      setError(`เพิ่มได้สูงสุด ${PROJECT_LIST_LIMITS.maxProjects} โครงการ`);
      return;
    }
    if (projects.includes(clean)) {
      setError('มีชื่อโครงการนี้อยู่ในรายการแล้ว');
      return;
    }
    await commit([...projects, clean]);
    setNewProjectName('');
  };

  const startEdit = (idx: number) => {
    setEditingIndex(idx);
    setEditingValue(projects[idx]);
    setError(null);
  };

  const cancelEdit = () => {
    setEditingIndex(null);
    setEditingValue('');
    setError(null);
  };

  const saveEdit = async () => {
    if (editingIndex === null) return;
    const oldName = projects[editingIndex];
    const clean = editingValue.trim().slice(0, PROJECT_LIST_LIMITS.projectNameMax);
    if (!clean) {
      setError('ชื่อโครงการต้องไม่เป็นค่าว่าง');
      return;
    }
    if (clean === oldName) {
      cancelEdit();
      return;
    }
    if (projects.some((item, i) => i !== editingIndex && item === clean)) {
      setError('มีชื่อโครงการนี้อยู่ในรายการแล้ว');
      return;
    }
    const next = projects.map((item, i) => (i === editingIndex ? clean : item));
    await commit(next, { renamedFrom: oldName, renamedTo: clean });
    setEditingIndex(null);
    setEditingValue('');
  };

  const handleDelete = async (idx: number) => {
    const targetName = projects[idx];
    const next = projects.filter((_, i) => i !== idx);
    if (editingIndex === idx) {
      setEditingIndex(null);
      setEditingValue('');
    }
    await commit(next, { deletedName: targetName });
  };

  const handleResetDefaults = async () => {
    setEditingIndex(null);
    setEditingValue('');
    await commit([...DEFAULT_PROJECT_OPTIONS]);
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-manager-title"
    >
      <div className="bg-white border border-slate-200 rounded-lg shadow-xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h2 id="project-manager-title" className="text-sm font-bold text-slate-900">
              จัดการรายชื่อโครงการ
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              เพิ่ม แก้ไข หรือลบชื่อโครงการที่ใช้เลือกในแบบฟอร์มสัญญา แบบ 8500
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Add New Project Row */}
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 space-y-2">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newProjectName}
              onChange={(e) => {
                setNewProjectName(e.target.value);
                if (error) setError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleAdd();
                }
              }}
              maxLength={PROJECT_LIST_LIMITS.projectNameMax}
              disabled={busy}
              placeholder="พิมพ์ชื่อโครงการใหม่ที่ต้องการเพิ่ม..."
              className="flex-1 px-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A]"
            />
            <button
              type="button"
              onClick={() => void handleAdd()}
              disabled={busy || !newProjectName.trim()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F294A] hover:bg-[#173B69] disabled:opacity-50 rounded-md cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              เพิ่มโครงการ
            </button>
          </div>
          {error && (
            <p className="text-xs text-red-700">{error}</p>
          )}
        </div>

        {/* Project List */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-200">
          {projects.length === 0 ? (
            <div className="py-10 px-5 text-center text-xs text-slate-500">
              ยังไม่มีรายชื่อโครงการ กรุณาเพิ่มโครงการใหม่ด้านบน หรือกดคืนค่าเริ่มต้น
            </div>
          ) : (
            projects.map((project, idx) => {
              const isRowEditing = editingIndex === idx;
              return (
                <div
                  key={`${idx}-${project}`}
                  className="px-5 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50/70"
                >
                  {isRowEditing ? (
                    <div className="flex-1 flex items-center gap-2">
                      <span className="text-xs font-mono text-slate-400 w-6 shrink-0">
                        {idx + 1}.
                      </span>
                      <input
                        type="text"
                        value={editingValue}
                        onChange={(e) => setEditingValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            void saveEdit();
                          } else if (e.key === 'Escape') {
                            e.preventDefault();
                            cancelEdit();
                          }
                        }}
                        maxLength={PROJECT_LIST_LIMITS.projectNameMax}
                        disabled={busy}
                        autoFocus
                        className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-[#0F294A] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20"
                      />
                      <button
                        type="button"
                        onClick={() => void saveEdit()}
                        disabled={busy}
                        aria-label="บันทึกชื่อโครงการ"
                        title="บันทึก"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-md cursor-pointer disabled:opacity-50"
                      >
                        <Check className="w-3.5 h-3.5" />
                        บันทึก
                      </button>
                      <button
                        type="button"
                        onClick={cancelEdit}
                        disabled={busy}
                        aria-label="ยกเลิกการแก้ไข"
                        title="ยกเลิก"
                        className="p-1.5 text-slate-500 hover:text-slate-800 rounded-md hover:bg-slate-100 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-baseline gap-2 min-w-0 flex-1">
                        <span className="text-xs font-mono text-slate-400 w-6 shrink-0">
                          {idx + 1}.
                        </span>
                        <span className="text-xs text-slate-800 break-words">
                          {project}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEdit(idx)}
                          disabled={busy}
                          aria-label={`แก้ไข ${project}`}
                          title="แก้ไขชื่อโครงการ"
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-600 hover:text-[#0F294A] hover:bg-slate-100 rounded cursor-pointer disabled:opacity-40"
                        >
                          <Pencil className="w-3 h-3" />
                          แก้ไข
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(idx)}
                          disabled={busy}
                          aria-label={`ลบ ${project}`}
                          title="ลบโครงการ"
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded cursor-pointer disabled:opacity-40"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500 tabular-nums">
              ทั้งหมด {projects.length} / {PROJECT_LIST_LIMITS.maxProjects} โครงการ
            </span>
            <button
              type="button"
              onClick={() => void handleResetDefaults()}
              disabled={busy}
              className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-slate-900 underline cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className="w-3 h-3" />
              คืนค่าเริ่มต้น (12 โครงการ)
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold text-white bg-[#0F294A] hover:bg-[#173B69] rounded-md cursor-pointer"
          >
            เสร็จสิ้น
          </button>
        </div>
      </div>
    </div>
  );
}
