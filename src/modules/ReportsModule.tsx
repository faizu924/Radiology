import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bold,
  CheckCircle2,
  Download,
  Eye,
  Italic,
  List,
  ListOrdered,
  Printer,
  Underline,
  UploadCloud,
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { useHospital } from '../context/HospitalContext';

export const ReportsModule: React.FC = () => {
  const {
    patients,
    reports,
    imagingRecords,
    createOrUpdateReport,
    updateReportStatus,
    addNotification,
    setActiveModule,
    currentUser,
  } = useHospital();

  const reportStats = useMemo(() => {
    const total = reports.length;
    const draft = reports.filter((r) => r.verificationStatus === 'Draft').length;
    const pending = reports.filter((r) => r.verificationStatus === 'Awaiting Verification').length;
    const verified = reports.filter((r) => r.verificationStatus === 'Verified').length;
    const released = reports.filter((r) => r.verificationStatus === 'Released').length;
    const critical = reports.filter((r) => r.critical).length;
    return { total, draft, pending, verified, released, critical };
  }, [reports]);

  const [selectedReportId, setSelectedReportId] = useState(reports[0]?.id || '');
  const activeReport = reports.find((r) => r.id === selectedReportId) || reports[0];
  const patient = patients.find((p) => p.id === activeReport?.patientId) || patients[0];

  const [findings, setFindings] = useState(
    activeReport?.findings ||
      'No evidence of acute intracranial hemorrhage or infarction.\nBrain parenchyma appears normal. Ventricles are normal in size.\nNo midline shift or mass effect.\nNo abnormal extra-axial fluid collection.'
  );
  const [impression, setImpression] = useState(
    activeReport?.impression || 'Normal MRI Scan of the brain.\nNo significant abnormality detected.'
  );
  const [recommendations, setRecommendations] = useState('Clinical correlation is recommended.');
  const [status, setStatus] = useState(activeReport?.verificationStatus || 'Awaiting Verification');
  const [savedNotice, setSavedNotice] = useState(false);

  const canVerify =
    currentUser.role === 'Radiologist' ||
    currentUser.role === 'Pathologist' ||
    currentUser.role === 'Administrator';

  const handleSelectReport = (id: string) => {
    setSelectedReportId(id);
    const r = reports.find((rep) => rep.id === id);
    if (r) {
      setFindings(r.findings);
      setImpression(r.impression);
      setStatus(r.verificationStatus);
    }
    setSavedNotice(false);
  };

  const applyTemplate = (tpl: string) => {
    if (tpl === 'Normal Brain MRI') {
      setFindings(
        'No evidence of acute intracranial hemorrhage or infarction.\nBrain parenchyma appears normal. Ventricles are normal in size.\nNo midline shift or mass effect.'
      );
      setImpression('Normal MRI Scan of the brain. No significant abnormality detected.');
    } else if (tpl === 'Normal Chest X-Ray') {
      setFindings('Lungs are clear bilaterally. Cardiothoracic ratio is normal. No pleural effusion or pneumothorax.');
      setImpression('Normal chest radiograph.');
    }
  };

  const handleSave = () => {
    if (!activeReport) return;
    createOrUpdateReport({
      ...activeReport,
      findings,
      impression,
      verificationStatus: status,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const downloadPdf = () => {
    if (!activeReport) return;
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text('BLOOMLIFE HOSPITAL - RADIOLOGY REPORT', 14, 18);
    doc.setFontSize(10);
    doc.text(`Report ID: ${activeReport.id}   |   UHID: ${activeReport.uhid}`, 14, 28);
    doc.text(`Patient: ${activeReport.patientName}   |   Doctor: ${activeReport.doctorName}`, 14, 35);
    doc.text(`Examination: ${activeReport.examinationType}`, 14, 42);
    doc.line(14, 46, 196, 46);
    doc.setFontSize(11);
    doc.text('Findings:', 14, 55);
    doc.setFontSize(10);
    doc.text(doc.splitTextToSize(findings, 180), 14, 62);
    doc.setFontSize(11);
    doc.text('Impression:', 14, 110);
    doc.setFontSize(10);
    doc.text(doc.splitTextToSize(impression, 180), 14, 117);
    doc.save(`${activeReport.id}_${activeReport.uhid}.pdf`);
  };

  const studyPreview = imagingRecords[0]?.previewUrl;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Radiology Reports</h1>
          <p className="text-xs text-slate-500 mt-0.5">Create and manage radiology reports</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedReportId}
            onChange={(e) => handleSelectReport(e.target.value)}
            className="text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white text-slate-700"
          >
            {reports.map((r) => (
              <option key={r.id} value={r.id}>
                {r.id} — {r.patientName} ({r.examinationType})
              </option>
            ))}
          </select>

          <button
            onClick={handleSave}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
          >
            Save Report
          </button>

          {canVerify && activeReport && activeReport.verificationStatus !== 'Released' && (
            <button
              onClick={() => updateReportStatus(activeReport.id, 'Released')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              Verify &amp; Release
            </button>
          )}
          {activeReport && (
            <button
              onClick={() => {
                createOrUpdateReport({ ...activeReport, critical: true });
                addNotification(
                  'Urgent examination',
                  `Critical Finding Alert: ${activeReport.examinationType}`,
                  `Urgent critical finding flagged by ${currentUser.name} for ${activeReport.patientName} (UHID: ${activeReport.uhid}).`,
                  'reports',
                  { relatedId: activeReport.id, uhid: activeReport.uhid, urgent: true }
                );
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold cursor-pointer"
            >
              <AlertTriangle className="w-4 h-4" />
              Flag Critical
            </button>
          )}
        </div>
      </div>

      {/* 6 Dashboard Statistics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Total Reports', value: reportStats.total, cls: 'text-sky-700 bg-sky-50' },
          { label: 'Draft Reports', value: reportStats.draft, cls: 'text-slate-700 bg-slate-100' },
          { label: 'Pending Verification', value: reportStats.pending, cls: 'text-amber-700 bg-amber-50' },
          { label: 'Verified Reports', value: reportStats.verified, cls: 'text-indigo-700 bg-indigo-50' },
          { label: 'Released Reports', value: reportStats.released, cls: 'text-emerald-700 bg-emerald-50' },
          { label: 'Critical Reports', value: reportStats.critical, cls: 'text-rose-700 bg-rose-50' },
        ].map((s) => (
          <div key={s.label} className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-2xs">
            <div className="text-[11px] font-medium text-slate-500">{s.label}</div>
            <div className={`inline-block mt-1 px-2.5 py-0.5 rounded-lg text-base font-bold ${s.cls}`}>
              {s.value}
            </div>
          </div>
        ))}
      </div>

      {savedNotice && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
          Report saved successfully.
        </div>
      )}

      {/* Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left 2 Columns */}
        <div className="lg:col-span-2 space-y-5">
          {/* Report Information */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-2xs text-xs">
            <h2 className="text-sm font-bold text-slate-900">Report Information</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Patient Name</label>
                <input
                  type="text"
                  readOnly
                  value={activeReport?.patientName || ''}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-slate-50 text-slate-700"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">UHID</label>
                <input
                  type="text"
                  readOnly
                  value={activeReport?.uhid || ''}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-slate-50 font-mono text-slate-700"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Age / Gender</label>
                <input
                  type="text"
                  readOnly
                  value={patient ? `${patient.age} / ${patient.gender}` : '45 / Male'}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-slate-50 text-slate-700"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Treating Doctor</label>
                <input
                  type="text"
                  readOnly
                  value={activeReport?.doctorName || ''}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-slate-50 text-slate-700"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Imaging Type</label>
                <input
                  type="text"
                  readOnly
                  value={activeReport?.examinationType || ''}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-slate-50 text-slate-700"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Date</label>
                <input
                  type="text"
                  readOnly
                  value={activeReport?.scanOrTestDate || ''}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-slate-50 text-slate-700"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Request ID</label>
                <input
                  type="text"
                  readOnly
                  value={activeReport?.id || ''}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-slate-50 font-mono text-slate-700"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">Clinical Information</label>
              <textarea
                rows={2}
                readOnly
                value="Headache and dizziness for the past 2 weeks. No history of trauma."
                className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-slate-50 text-slate-600"
              />
            </div>
          </div>

          {/* Findings & Impression */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
            <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2 shadow-2xs">
              <div className="font-bold text-slate-900">Findings</div>
              <div className="flex items-center gap-2 bg-slate-100 rounded-lg px-2.5 py-1.5 text-slate-600">
                <select
                  onChange={(e) => applyTemplate(e.target.value)}
                  className="bg-white border border-slate-200 rounded-md px-2 py-0.5 text-[11px]"
                  defaultValue=""
                >
                  <option value="" disabled>
                    Normal Templates
                  </option>
                  <option value="Normal Brain MRI">Normal Brain MRI</option>
                  <option value="Normal Chest X-Ray">Normal Chest X-Ray</option>
                </select>
                <Bold className="w-3.5 h-3.5 cursor-pointer" />
                <Italic className="w-3.5 h-3.5 cursor-pointer" />
                <Underline className="w-3.5 h-3.5 cursor-pointer" />
                <List className="w-3.5 h-3.5 cursor-pointer" />
                <ListOrdered className="w-3.5 h-3.5 cursor-pointer" />
              </div>
              <textarea
                rows={6}
                value={findings}
                onChange={(e) => setFindings(e.target.value)}
                className="w-full border border-slate-200 rounded-xl p-3 text-slate-700 leading-relaxed"
              />
              <div className="text-right text-[10px] text-slate-400">{findings.length}/2000</div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2 shadow-2xs">
              <div className="font-bold text-slate-900">Impression</div>
              <div className="flex items-center gap-2 bg-slate-100 rounded-lg px-2.5 py-1.5 text-slate-600">
                <Bold className="w-3.5 h-3.5 cursor-pointer" />
                <Italic className="w-3.5 h-3.5 cursor-pointer" />
                <Underline className="w-3.5 h-3.5 cursor-pointer" />
                <List className="w-3.5 h-3.5 cursor-pointer" />
                <ListOrdered className="w-3.5 h-3.5 cursor-pointer" />
              </div>
              <textarea
                rows={6}
                value={impression}
                onChange={(e) => setImpression(e.target.value)}
                className="w-full border border-slate-200 rounded-xl p-3 text-slate-700 leading-relaxed"
              />
              <div className="text-right text-[10px] text-slate-400">{impression.length}/2000</div>
            </div>
          </div>

          {/* Recommendations & Attachments */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
            <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2 shadow-2xs">
              <div className="font-bold text-slate-900">Recommendations</div>
              <textarea
                rows={3}
                value={recommendations}
                onChange={(e) => setRecommendations(e.target.value)}
                className="w-full border border-slate-200 rounded-xl p-3 text-slate-700"
              />
              <div className="text-right text-[10px] text-slate-400">{recommendations.length}/1000</div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2 shadow-2xs">
              <div className="font-bold text-slate-900">Attachments</div>
              <label className="border-2 border-dashed border-slate-200 rounded-xl p-4 flex flex-col items-center justify-center text-center cursor-pointer hover:bg-slate-50">
                <UploadCloud className="w-5 h-5 text-slate-400 mb-1" />
                <span className="font-medium text-slate-700">Drag and Drop files here or Browse</span>
                <span className="text-[10px] text-slate-400 mt-1">
                  Supported formats: PDF, DOC, JPG, PNG (Max size: 10MB)
                </span>
                <input type="file" className="hidden" />
              </label>
            </div>
          </div>
        </div>

        {/* Right Column: Study Information & Report Status */}
        <div className="space-y-5 text-xs">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-2xs">
            <h2 className="text-sm font-bold text-slate-900">Study Information</h2>
            {studyPreview && (
              <div className="rounded-xl overflow-hidden bg-slate-950 border border-slate-200">
                <img src={studyPreview} alt="Study Preview" className="w-full h-40 object-cover" />
              </div>
            )}
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Modality</span>
                <span className="font-semibold text-slate-900">MRI</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Body Part</span>
                <span className="font-semibold text-slate-900">Brain</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Series Description</span>
                <span className="font-semibold text-slate-900">T1 Sagittal</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">No. of Images</span>
                <span className="font-semibold text-slate-900">25</span>
              </div>
            </div>
            <button
              onClick={() => setActiveModule('imaging')}
              className="w-full py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-4 h-4 text-sky-600" />
              View Images
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-2xs">
            <h2 className="text-sm font-bold text-slate-900">Report Status</h2>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as typeof status)}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white text-slate-700"
              >
                <option value="Draft">Draft</option>
                <option value="Awaiting Verification">Awaiting Verification</option>
                <option value="Verified">Verified</option>
                <option value="Released">Released</option>
              </select>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Priority</span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold">
                Routine
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Report Date</span>
              <span className="font-medium text-slate-800">{activeReport?.reportDate}</span>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-2.5">
              <div className="flex items-start gap-2">
                <span className="w-2 h-2 rounded-full bg-sky-500 mt-1" />
                <div>
                  <div className="font-semibold text-slate-800">Draft Created</div>
                  <div className="text-[10px] text-slate-400">{activeReport?.reportingSpecialist}</div>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <span className="w-2 h-2 rounded-full bg-sky-500 mt-1" />
                <div>
                  <div className="font-semibold text-slate-800">Image Reviewed</div>
                  <div className="text-[10px] text-slate-400">{activeReport?.reportingSpecialist}</div>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 mt-1" />
                <div>
                  <div className="font-semibold text-slate-800">{status}</div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                onClick={() => window.print()}
                className="py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print
              </button>
              <button
                onClick={downloadPdf}
                className="py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                PDF
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
