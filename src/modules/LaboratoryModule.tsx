import React, { useMemo, useState } from 'react';
import {
  CheckCircle,
  FlaskConical,
  Plus,
  Search,
  TestTube2,
  X,
} from 'lucide-react';
import { useHospital } from '../context/HospitalContext';
import { StatusBadge } from '../components/StatusBadge';
import { DOCTORS, TECHNICIANS } from '../data/seedData';
import type {
  LabCategory,
  LabResultParameter,
  LabStatus,
  LaboratoryRequest,
  PriorityLevel,
} from '../types/hospital';

const LAB_CATEGORIES: LabCategory[] = [
  'Blood Tests',
  'Urine Tests',
  'Biochemistry',
  'Hematology',
  'Microbiology',
  'Pathology',
];

export const LaboratoryModule: React.FC = () => {
  const {
    patients,
    labRequests,
    createLabRequest,
    updateLabStatus,
    saveLabResults,
    currentUser,
  } = useHospital();

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<string>('All');
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [detailLab, setDetailLab] = useState<LaboratoryRequest | null>(null);

  // New Lab Request State
  const [patientId, setPatientId] = useState(patients[0]?.id || '');
  const [referringDoctor, setReferringDoctor] = useState(DOCTORS[0].name);
  const [category, setCategory] = useState<LabCategory>('Blood Tests');
  const [testName, setTestName] = useState('Complete Blood Count (CBC)');
  const [sampleType, setSampleType] = useState('EDTA Whole Blood');
  const [assignedTechnician, setAssignedTechnician] = useState(
    TECHNICIANS.find((t) => t.department === 'Laboratory')?.name || 'Rohan Kulkarni'
  );
  const [priority, setPriority] = useState<PriorityLevel>('Normal');
  const [clinicalNotes, setClinicalNotes] = useState('');

  // Result Entry State
  const [resultRows, setResultRows] = useState<LabResultParameter[]>([]);
  const [sampleIdInput, setSampleIdInput] = useState('');

  const filtered = useMemo(() => {
    return labRequests.filter((l) => {
      const matchesSearch =
        l.patientName.toLowerCase().includes(search.toLowerCase()) ||
        l.uhid.toLowerCase().includes(search.toLowerCase()) ||
        l.testName.toLowerCase().includes(search.toLowerCase()) ||
        l.id.toLowerCase().includes(search.toLowerCase());
      const matchesCat = catFilter === 'All' || l.category === catFilter;
      return matchesSearch && matchesCat;
    });
  }, [labRequests, search, catFilter]);

  const openDetails = (lab: LaboratoryRequest) => {
    setDetailLab(lab);
    setSampleIdInput(lab.sampleId || `SMP-${Math.floor(9020 + Math.random() * 900)}`);
    setResultRows(
      lab.results.length > 0
        ? lab.results
        : [{ parameter: '', value: '', unit: '', referenceRange: '', flag: 'Normal' }]
    );
  };

  const handleCreateLab = (e: React.FormEvent) => {
    e.preventDefault();
    const patient = patients.find((p) => p.id === patientId);
    if (!patient) return;
    createLabRequest({
      patientId: patient.id,
      patientName: patient.name,
      uhid: patient.uhid,
      referringDoctor,
      category,
      testName,
      sampleType,
      assignedTechnician,
      priority,
      clinicalNotes,
    });
    setNewModalOpen(false);
    setClinicalNotes('');
  };

  const canVerify =
    currentUser.role === 'Pathologist' || currentUser.role === 'Administrator';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Laboratory Tests</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Sample collection tracking, processing status, and clinical result verification
          </p>
        </div>
        <button
          onClick={() => setNewModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-xs cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          New Lab Test Request
        </button>
      </div>

      {/* Category Pills & Search */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-2xs">
        <div className="flex flex-wrap gap-1.5">
          {(['All', ...LAB_CATEGORIES] as const).map((c) => (
            <button
              key={c}
              onClick={() => setCatFilter(c)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                catFilter === c
                  ? 'bg-sky-100 text-sky-800'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="relative max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Request ID, Patient, UHID, Test..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl"
          />
        </div>
      </div>

      {/* Lab Requests Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Request ID</th>
                <th className="py-3 px-4">Patient &amp; UHID</th>
                <th className="py-3 px-4">Test &amp; Category</th>
                <th className="py-3 px-4">Sample Type</th>
                <th className="py-3 px-4">Technician</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.map((lab) => (
                <tr key={lab.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-mono text-slate-600">{lab.id}</td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-900">{lab.patientName}</div>
                    <div className="text-[11px] text-slate-500">
                      UHID: {lab.uhid} • {lab.referringDoctor}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-800">{lab.testName}</div>
                    <div className="text-[11px] text-slate-500">{lab.category}</div>
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    {lab.sampleType}
                    {lab.sampleId && (
                      <div className="text-[10px] font-mono text-sky-600">{lab.sampleId}</div>
                    )}
                  </td>
                  <td className="py-3 px-4 text-slate-600">{lab.assignedTechnician}</td>
                  <td className="py-3 px-4">
                    <StatusBadge status={lab.priority} />
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge status={lab.status} />
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => openDetails(lab)}
                      className="inline-flex items-center gap-1 text-sky-600 hover:text-sky-800 font-semibold cursor-pointer"
                    >
                      <FlaskConical className="w-3.5 h-3.5" />
                      Track / Results
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Test Details & Result Entry Modal */}
      {detailLab && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto p-5 space-y-5 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {detailLab.testName} ({detailLab.id})
                </h3>
                <p className="text-slate-500">
                  {detailLab.patientName} (UHID: {detailLab.uhid}) • {detailLab.referringDoctor}
                </p>
              </div>
              <button onClick={() => setDetailLab(null)} className="text-slate-400 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Sample Tracking */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2 font-bold text-slate-800">
                <TestTube2 className="w-4 h-4 text-sky-600" />
                Sample Tracking &amp; Processing Status
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="text"
                  value={sampleIdInput}
                  onChange={(e) => setSampleIdInput(e.target.value)}
                  placeholder="Sample Barcode ID"
                  className="border border-slate-200 rounded-lg px-3 py-1.5 bg-white font-mono"
                />
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      'Sample Collection Pending',
                      'Sample Collected',
                      'Processing',
                      'Results Ready',
                      'Completed',
                    ] as LabStatus[]
                  ).map((st) => (
                    <button
                      key={st}
                      onClick={() => {
                        updateLabStatus(detailLab.id, st, sampleIdInput);
                        setDetailLab({ ...detailLab, status: st, sampleId: sampleIdInput });
                      }}
                      className={`px-2.5 py-1.5 rounded-lg font-medium border cursor-pointer ${
                        detailLab.status === st
                          ? 'bg-sky-600 text-white border-sky-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Result Entry Table */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-900">Laboratory Result Parameters</h4>
                <button
                  type="button"
                  onClick={() =>
                    setResultRows((prev) => [
                      ...prev,
                      { parameter: '', value: '', unit: '', referenceRange: '', flag: 'Normal' },
                    ])
                  }
                  className="text-sky-600 hover:text-sky-700 font-semibold cursor-pointer"
                >
                  + Add Parameter
                </button>
              </div>

              <div className="space-y-2">
                {resultRows.map((row, idx) => (
                  <div key={idx} className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                    <input
                      type="text"
                      placeholder="Parameter"
                      value={row.parameter}
                      onChange={(e) => {
                        const copy = [...resultRows];
                        copy[idx].parameter = e.target.value;
                        setResultRows(copy);
                      }}
                      className="border border-slate-200 rounded-lg px-2.5 py-1.5"
                    />
                    <input
                      type="text"
                      placeholder="Value"
                      value={row.value}
                      onChange={(e) => {
                        const copy = [...resultRows];
                        copy[idx].value = e.target.value;
                        setResultRows(copy);
                      }}
                      className="border border-slate-200 rounded-lg px-2.5 py-1.5"
                    />
                    <input
                      type="text"
                      placeholder="Unit"
                      value={row.unit}
                      onChange={(e) => {
                        const copy = [...resultRows];
                        copy[idx].unit = e.target.value;
                        setResultRows(copy);
                      }}
                      className="border border-slate-200 rounded-lg px-2.5 py-1.5"
                    />
                    <input
                      type="text"
                      placeholder="Ref Range"
                      value={row.referenceRange}
                      onChange={(e) => {
                        const copy = [...resultRows];
                        copy[idx].referenceRange = e.target.value;
                        setResultRows(copy);
                      }}
                      className="border border-slate-200 rounded-lg px-2.5 py-1.5"
                    />
                    <select
                      value={row.flag}
                      onChange={(e) => {
                        const copy = [...resultRows];
                        copy[idx].flag = e.target.value as LabResultParameter['flag'];
                        setResultRows(copy);
                      }}
                      className="border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white"
                    >
                      <option value="Normal">Normal</option>
                      <option value="High">High</option>
                      <option value="Low">Low</option>
                      <option value="Critical">Critical</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => {
                  saveLabResults(
                    detailLab.id,
                    resultRows.filter((r) => r.parameter.trim() !== ''),
                    false
                  );
                  setDetailLab(null);
                }}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
              >
                Save Results
              </button>
              {canVerify && (
                <button
                  onClick={() => {
                    saveLabResults(
                      detailLab.id,
                      resultRows.filter((r) => r.parameter.trim() !== ''),
                      true
                    );
                    setDetailLab(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
                >
                  <CheckCircle className="w-4 h-4" />
                  Verify &amp; Release Results
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* New Lab Request Modal */}
      {newModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-lg p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">New Laboratory Test Request</h3>
              <button onClick={() => setNewModalOpen(false)} className="text-slate-400 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateLab} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Patient</label>
                  <select
                    value={patientId}
                    onChange={(e) => setPatientId(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white"
                  >
                    {patients.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.uhid})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Referring Doctor</label>
                  <select
                    value={referringDoctor}
                    onChange={(e) => setReferringDoctor(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white"
                  >
                    {DOCTORS.map((d) => (
                      <option key={d.id} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as LabCategory)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white"
                  >
                    {LAB_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white"
                  >
                    <option value="Normal">Normal</option>
                    <option value="Urgent">Urgent</option>
                    <option value="STAT">STAT</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Test Name</label>
                  <input
                    type="text"
                    value={testName}
                    onChange={(e) => setTestName(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2"
                    required
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Sample Type</label>
                  <input
                    type="text"
                    value={sampleType}
                    onChange={(e) => setSampleType(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Assigned Technician</label>
                <select
                  value={assignedTechnician}
                  onChange={(e) => setAssignedTechnician(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white"
                >
                  {TECHNICIANS.filter((t) => t.department === 'Laboratory').map((t) => (
                    <option key={t.id} value={t.name}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Clinical Notes</label>
                <textarea
                  rows={2}
                  value={clinicalNotes}
                  onChange={(e) => setClinicalNotes(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setNewModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-sky-600 text-white font-semibold cursor-pointer"
                >
                  Create Lab Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
