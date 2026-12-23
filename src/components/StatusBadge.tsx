import React from 'react';

interface StatusBadgeProps {
  status: string;
}

const COLOR_MAP: Record<string, string> = {
  // Priorities
  Normal: 'bg-slate-100 text-slate-700 border-slate-200',
  Urgent: 'bg-amber-50 text-amber-700 border-amber-200',
  STAT: 'bg-rose-50 text-rose-700 border-rose-200 font-semibold',

  // Appointment & Request Statuses
  New: 'bg-sky-50 text-sky-700 border-sky-200',
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  Accepted: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Scheduled: 'bg-sky-50 text-sky-700 border-sky-200',
  Confirmed: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  Arrived: 'bg-violet-50 text-violet-700 border-violet-200',
  'In Progress': 'bg-blue-50 text-blue-700 border-blue-200',
  Processing: 'bg-blue-50 text-blue-700 border-blue-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Cancelled: 'bg-rose-50 text-rose-700 border-rose-200',

  // Lab Statuses
  Requested: 'bg-slate-100 text-slate-700 border-slate-200',
  'Sample Collection Pending': 'bg-amber-50 text-amber-700 border-amber-200',
  'Sample Collected': 'bg-cyan-50 text-cyan-700 border-cyan-200',
  'Results Ready': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Verified: 'bg-emerald-50 text-emerald-700 border-emerald-200',

  // Report & Image Statuses
  Draft: 'bg-slate-100 text-slate-700 border-slate-200',
  'Awaiting Verification': 'bg-amber-50 text-amber-700 border-amber-200',
  Released: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Uploaded: 'bg-sky-50 text-sky-700 border-sky-200',
  'DICOM Verified': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Reviewed: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Archived: 'bg-slate-100 text-slate-600 border-slate-200',
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const cls = COLOR_MAP[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${cls}`}
    >
      {status}
    </span>
  );
};
