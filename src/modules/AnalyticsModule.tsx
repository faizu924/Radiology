import React, { useMemo, useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { useHospital } from '../context/HospitalContext';
import { TECHNICIANS } from '../data/seedData';

export const AnalyticsModule: React.FC = () => {
  const { patients, appointments, labRequests, reports } = useHospital();
  const [range, setRange] = useState<'Today' | 'This Week' | 'This Month' | 'Last 3 Months' | 'Custom'>('This Month');

  const metrics = useMemo(() => {
    const totalScans = appointments.length;
    const totalLabs = labRequests.length;
    const completedScans = appointments.filter((a) => a.status === 'Completed').length;
    const completedLabs = labRequests.filter(
      (l) => l.status === 'Verified' || l.status === 'Completed'
    ).length;
    const completedExams = completedScans + completedLabs;
    const pendingExams = totalScans + totalLabs - completedExams;

    const scanDist = [
      { label: 'X-ray', count: appointments.filter((a) => a.scanType === 'X-ray').length, color: 'bg-sky-500' },
      { label: 'CT Scan', count: appointments.filter((a) => a.scanType === 'CT Scan').length, color: 'bg-indigo-500' },
      { label: 'MRI', count: appointments.filter((a) => a.scanType === 'MRI').length, color: 'bg-violet-500' },
      { label: 'Ultrasound', count: appointments.filter((a) => a.scanType === 'Ultrasound').length, color: 'bg-cyan-500' },
    ];

    const techWorkload = TECHNICIANS.map((t) => ({
      name: t.name,
      dept: t.department,
      count:
        appointments.filter((a) => a.assignedTechnician === t.name).length +
        labRequests.filter((l) => l.assignedTechnician === t.name).length,
    }));

    return {
      totalScans,
      totalLabs,
      completedExams,
      pendingExams,
      avgTat: '2.4 hrs',
      totalPatients: patients.length,
      scanDist,
      techWorkload,
    };
  }, [appointments, labRequests, patients]);

  const exportCsv = () => {
    const rows = [
      ['Metric', 'Value'],
      ['Total Scans', String(metrics.totalScans)],
      ['Total Lab Tests', String(metrics.totalLabs)],
      ['Completed Examinations', String(metrics.completedExams)],
      ['Pending Examinations', String(metrics.pendingExams)],
      ['Total Patients', String(metrics.totalPatients)],
      ['Total Reports', String(reports.length)],
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bloomlife_analytics_${range.toLowerCase().replace(/\s+/g, '_')}.csv`;
    a.click();
  };

  const exportPdf = () => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text('BLOOMLIFE HOSPITAL - ANALYTICS SUMMARY', 14, 20);
    doc.setFontSize(10);
    doc.text(`Date Range: ${range}`, 14, 28);
    doc.text(`Total Scans: ${metrics.totalScans}`, 14, 40);
    doc.text(`Total Laboratory Tests: ${metrics.totalLabs}`, 14, 48);
    doc.text(`Completed Examinations: ${metrics.completedExams}`, 14, 56);
    doc.text(`Pending Examinations: ${metrics.pendingExams}`, 14, 64);
    doc.text(`Average Report Turnaround Time: ${metrics.avgTat}`, 14, 72);
    doc.text(`Total Patients: ${metrics.totalPatients}`, 14, 80);
    doc.save('bloomlife_analytics_summary.pdf');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Analytics &amp; Reports</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Departmental throughput, modality distribution, and turnaround performance
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex bg-white border border-slate-200 rounded-xl p-1">
            {(['Today', 'This Week', 'This Month', 'Last 3 Months', 'Custom'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  range === r ? 'bg-sky-100 text-sky-800' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <button
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            Export CSV
          </button>

          <button
            onClick={exportPdf}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export PDF
          </button>
        </div>
      </div>

      {/* Top 6 Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        {[
          { label: 'Total Scans', value: metrics.totalScans },
          { label: 'Total Lab Tests', value: metrics.totalLabs },
          { label: 'Completed Exams', value: metrics.completedExams },
          { label: 'Pending Exams', value: metrics.pendingExams },
          { label: 'Avg Turnaround', value: metrics.avgTat },
          { label: 'Total Patients', value: metrics.totalPatients },
        ].map((s) => (
          <div key={s.label} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs">
            <div className="text-xs font-medium text-slate-500">{s.label}</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{s.value}</div>
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Scan Type Distribution */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Scan Type Distribution</h2>
          <div className="space-y-3">
            {metrics.scanDist.map((item) => (
              <div key={item.label}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium text-slate-700">{item.label}</span>
                  <span className="font-bold text-slate-900">{item.count} scans</span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${item.color} rounded-full`}
                    style={{ width: `${Math.min(100, Math.max(8, item.count * 25))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Technician Workload */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Technician Workload</h2>
          <div className="space-y-3">
            {metrics.techWorkload.map((t) => (
              <div key={t.name}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium text-slate-700">
                    {t.name} <span className="text-slate-400">({t.dept})</span>
                  </span>
                  <span className="font-bold text-slate-900">{t.count} assigned</span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-sky-500 rounded-full"
                    style={{ width: `${Math.min(100, Math.max(8, t.count * 25))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
