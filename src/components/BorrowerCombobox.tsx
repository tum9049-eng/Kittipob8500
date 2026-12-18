import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { BORROWER_DIRECTORY } from '../data/borrowerDirectory';

interface BorrowerComboboxProps {
  value: string;
  onChange: (nextValue: string) => void;
  placeholder?: string;
  required?: boolean;
  maxLength?: number;
  compact?: boolean;
  id?: string;
}

export function BorrowerCombobox({
  value,
  onChange,
  placeholder = 'พิมพ์เพื่อค้นหา หรือเลือกชื่อผู้ยืม...',
  required = false,
  maxLength = 120,
  compact = false,
  id,
}: BorrowerComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlightedIdx, setHighlightedIdx] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const searchText = open ? query : value;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return BORROWER_DIRECTORY;
    return BORROWER_DIRECTORY.filter((name) => name.toLowerCase().includes(q));
  }, [query]);

  useEffect(() => {
    setHighlightedIdx(0);
  }, [query, open]);

  const handleSelect = (name: string) => {
    onChange(name);
    setQuery('');
    setOpen(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.slice(0, maxLength);
    setQuery(val);
    onChange(val);
    if (!open) setOpen(true);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      setOpen(true);
      return;
    }
    if (!open) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIdx((prev) => (filtered.length > 0 ? (prev + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIdx((prev) =>
        filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0
      );
    } else if (e.key === 'Enter' && filtered.length > 0) {
      e.preventDefault();
      handleSelect(filtered[highlightedIdx] ?? filtered[0]);
    } else if (e.key === 'Escape') {
      setOpen(false);
      setQuery('');
    }
  };

  const handleClear = () => {
    onChange('');
    setQuery('');
    setOpen(true);
    inputRef.current?.focus();
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="relative flex items-center">
        <Search
          className={`pointer-events-none absolute left-2.5 text-slate-400 ${
            compact ? 'w-3.5 h-3.5' : 'w-4 h-4'
          }`}
        />
        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          value={open && query !== '' ? query : value}
          onFocus={() => {
            setOpen(true);
            setQuery('');
          }}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          maxLength={maxLength}
          required={required}
          placeholder={placeholder}
          autoComplete="off"
          className={`w-full border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A] ${
            compact
              ? 'pl-8 pr-14 py-1.5 text-xs'
              : 'pl-9 pr-14 py-2 text-sm'
          }`}
        />
        <div className="absolute right-1.5 flex items-center gap-0.5">
          {value && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="ล้างชื่อผู้ยืม"
              className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setOpen((prev) => !prev);
              setQuery('');
              if (!open) inputRef.current?.focus();
            }}
            aria-label="เปิดรายชื่อผู้ยืม"
            className="p-1 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
            />
          </button>
        </div>
      </div>

      {open && (
        <div className="absolute z-50 mt-1 w-full bg-white border border-slate-200 rounded-md shadow-lg overflow-hidden">
          <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
            <span>รายชื่อบุคลากรในบัญชี</span>
            <span className="font-mono tabular-nums">
              {filtered.length}/{BORROWER_DIRECTORY.length} รายชื่อ
            </span>
          </div>

          <ul
            role="listbox"
            className="max-h-60 overflow-y-auto py-1 divide-y divide-slate-100"
          >
            {filtered.length === 0 ? (
              <li className="px-3 py-3 text-xs text-slate-500 text-center">
                ไม่พบรายชื่อ &ldquo;{searchText}&rdquo; ในบัญชี (สามารถพิมพ์ชื่อใหม่ใช้งานได้ทันที)
              </li>
            ) : (
              filtered.map((name, idx) => {
                const isSelected = name === value;
                const isHighlighted = idx === highlightedIdx;
                return (
                  <li key={name} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleSelect(name);
                      }}
                      onMouseEnter={() => setHighlightedIdx(idx)}
                      className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#0F294A]/8 text-[#0F294A] font-semibold'
                          : isHighlighted
                          ? 'bg-slate-100 text-slate-900'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="truncate">{name}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-[#0F294A] shrink-0" />}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
