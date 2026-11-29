import React, { useState, useEffect } from 'react';
import { X, Flag, ShieldAlert } from 'lucide-react';
import { ReportReason } from './types';
import { REPORT_REASON_LABELS } from './communityData';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  target: {
    targetType: 'post' | 'comment' | 'user' | 'rating' | 'message';
    targetId: string;
    targetPreview: string;
    targetOwnerId?: string;
  } | null;
  onSubmitReport: (reason: ReportReason, explanation: string) => void;
}

const REASONS: ReportReason[] = [
  'spam',
  'harassment',
  'fake_opportunity',
  'misleading_info',
  'impersonation',
  'inappropriate_content',
  'other',
];

export const ReportModal: React.FC<ReportModalProps> = ({
  isOpen,
  onClose,
  target,
  onSubmitReport,
}) => {
  const [reason, setReason] = useState<ReportReason>('spam');
  const [explanation, setExplanation] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !target) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitReport(reason, explanation.trim());
    setReason('spam');
    setExplanation('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Report ${target.targetType}`}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white dark:bg-[#0D1527] border border-[#E5EAF2] dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E5EAF2] dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Flag className="w-4 h-4 text-rose-600" />
            <h3 className="text-sm font-bold text-[#081440] dark:text-white capitalize">
              Report {target.targetType}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report dialog"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
            {target.targetPreview}
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Select a reason
            </label>
            {REASONS.map((r) => (
              <label
                key={r}
                className={`flex items-center gap-2.5 p-2.5 rounded-lg border cursor-pointer text-xs transition-colors ${
                  reason === r
                    ? 'border-[#081440] dark:border-[#489FFF] bg-[#489FFF]/8 text-slate-900 dark:text-white font-medium'
                    : 'border-[#E5EAF2] dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
              >
                <input
                  type="radio"
                  name="report-reason"
                  value={r}
                  checked={reason === r}
                  onChange={() => setReason(r)}
                  className="accent-[#081440] dark:accent-[#489FFF]"
                />
                <span>{REPORT_REASON_LABELS[r]}</span>
              </label>
            ))}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Additional context <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <textarea
              rows={3}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="Provide any details that will help FOGSLY moderators investigate fairly..."
              className="w-full px-3 py-2 text-xs rounded-lg bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5EAF2] dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex items-start gap-2 text-[11px] text-slate-500">
            <ShieldAlert className="w-4 h-4 shrink-0 text-slate-400 mt-0.5" />
            <span>
              Reports enter the moderator review queue. Accounts are never penalized automatically without moderator investigation.
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg border border-[#E5EAF2] dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
            >
              Submit Report
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
