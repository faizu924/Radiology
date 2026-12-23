import React, { useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { useHospital } from '../context/HospitalContext';
import { StatusBadge } from '../components/StatusBadge';
import { DOCTORS } from '../data/seedData';
import type { PriorityLevel } from '../types/hospital';

export const DashboardModule: React.FC = () => {
  const {
    patients,
    requests,
    appointments,
    createDoctorReferral,
    setActiveModule,
    setSelectedPatientId,
    currentUser,
  } = useHospital();

  const [patientType, setPatientType] = useState<'All' | 'IP' | 'OP'>('All');
  const [imagingTypeFilter, setImagingTypeFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [paymentFilter, setPaymentFilter] = useState('All');
  const [phoneSearch, setPhoneSearch] = useState('');
  const [referralModalOpen, setReferralModalOpen] = useState(false);

  // Doctor Referral Form State
  const [selectedPatientIdLocal, setSelectedPatientIdLocal] = useState(patients[0]?.id || '');
  const [referringDoctor, setReferringDoctor] = useState(DOCTORS[0].name);
  const [targetDept, setTargetDept] = useState<'Radiology' | 'Laboratory'>('Radiology');
  const [examType, setExamType] = useState('MRI');
  const [bodyPart, setBodyPart] = useState('Left Knee');
  const [priority, setPriority] = useState<PriorityLevel>('Normal');
  const [clinicalNotes, setClinicalNotes] = useState('');

  const stats = useMemo(() => {
    const total = appointments.length + requests.length;
    const pending = requests.filter((r) => r.status === 'New' || r.status === 'Accepted').length +
      appointments.filter((a) => a.status === 'Pending').length;
    const scheduled = appointments.filter((a) => a.status === 'Scheduled' || a.status === 'Confirmed').length;
    const inProgress = appointments.filter((a) => a.status === 'In Progress' || a.status === 'Arrived').length;
    const completed = appointments.filter((a) => a.status === 'Completed').length;
    return { total, pending, scheduled, inProgress, completed };
  }, [requests, appointments]);

  const combinedRows = useMemo(() => {
    return appointments.map((apt, idx) => ({
      id: apt.id,
      patientId: apt.patientId,
      patientType: (idx % 2 === 0 ? 'IP' : 'OP') as 'IP' | 'OP',
      requestId: `RX - ${1001 + idx}`,
      requestDateTime: apt.createdAt,
      uhid: apt.uhid,
      patientName: apt.patientName,
      phone: apt.phone,
      doctor: apt.referringDoctor,
      type: `${apt.scanType} ${apt.bodyPart}`,
      scanType: apt.scanType,
      priority: apt.priority,
      scheduleBy: apt.assignedTechnician,
      scheduleDateTime: `${apt.appointmentDate} ${apt.appointmentTime}`,
      status: apt.status,
      paymentStatus: apt.status === 'Completed' ? 'Paid' : 'Not Paid',
    })).filter((row) => {
      if (patientType !== 'All' && row.patientType !== patientType) return false;
      if (imagingTypeFilter !== 'All' && row.scanType !== imagingTypeFilter) return false;
      if (priorityFilter !== 'All' && row.priority !== priorityFilter) return false;
      if (statusFilter !== 'All' && row.status !== statusFilter) return false;
      if (paymentFilter !== 'All' && row.paymentStatus !== paymentFilter) return false;
      if (phoneSearch && !row.phone.toLowerCase().includes(phoneSearch.toLowerCase()) && !row.patientName.toLowerCase().includes(phoneSearch.toLowerCase())) return false;
      return true;
    });
  }, [appointments, patientType, imagingTypeFilter, priorityFilter, statusFilter, paymentFilter, phoneSearch]);

  const handleCreateReferral = (e: React.FormEvent) => {
    e.preventDefault();
    const patient = patients.find((p) => p.id === selectedPatientIdLocal);
    if (!patient) return;

    createDoctorReferral({
      patientId: patient.id,
      patientName: patient.name,
      uhid: patient.uhid,
      phone: patient.phone,
      referringDoctor,
      department: DOCTORS.find((d) => d.name === referringDoctor)?.department || 'General',
      targetDepartment: targetDept,
      examinationType: examType,
      bodyPart: targetDept === 'Radiology' ? bodyPart : undefined,
      clinicalNotes: clinicalNotes || 'Referred for diagnostic evaluation.',
      priority,
    });
    setClinicalNotes('');
    setReferralModalOpen(false);
  };

  const summaryCards = [
    {
      label: 'Total Requests',
      value: stats.total,
      icon: <FileText className="w-5 h-5 text-white" />,
      circleBg: 'bg-rose-500',
      cardBg: 'bg-rose-50/40',
    },
    {
      label: 'Pending',
      value: stats.pending,
      icon: <Clock className="w-5 h-5 text-white" />,
      circleBg: 'bg-sky-500',
      cardBg: 'bg-sky-50/40',
    },
    {
      label: 'Scheduled',
      value: stats.scheduled,
      icon: <Activity className="w-5 h-5 text-white" />,
      circleBg: 'bg-amber-500',
      cardBg: 'bg-amber-50/40',
    },
    {
      label: 'In Progress',
      value: stats.inProgress,
      icon: <Activity className="w-5 h-5 text-white" />,
      circleBg: 'bg-fuchsia-500',
      cardBg: 'bg-fuchsia-50/40',
    },
    {
      label: 'Completed',
      value: stats.completed,
      icon: <CheckCircle2 className="w-5 h-5 text-white" />,
      circleBg: 'bg-indigo-500',
      cardBg: 'bg-indigo-50/40',
    },
  ];

  const canCreateReferral =
    currentUser.role === 'Doctor' ||
    currentUser.role === 'Administrator' ||
    currentUser.role === 'Radiology Staff';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Manage and track all imaging request
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            View, filter and manage all IP and OP imaging requests
          </p>
        </div>
        {canCreateReferral && (
          <button
            onClick={() => setReferralModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-xs cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            New Imaging Request
          </button>
        )}
      </div>

      {/* Filter Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-4 shadow-2xs">
        <div>
          <div className="text-xs font-semibold text-slate-700 mb-2">Patient Type</div>
          <div className="inline-flex items-center gap-2">
            {(['All', 'IP', 'OP'] as const).map((pt) => (
              <button
                key={pt}
                onClick={() => setPatientType(pt)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                  patientType === pt
                    ? 'bg-sky-50 border-sky-300 text-sky-700'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {pt === 'All' ? 'All Patients' : `${pt} Patients`}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Imaging Type</label>
            <select
              value={imagingTypeFilter}
              onChange={(e) => setImagingTypeFilter(e.target.value)}
              className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white text-slate-700"
            >
              <option value="All">All Types</option>
              <option value="X-ray">X-ray</option>
              <option value="CT Scan">CT Scan</option>
              <option value="MRI">MRI</option>
              <option value="Ultrasound">Ultrasound</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Priority</label>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white text-slate-700"
            >
              <option value="All">All Priorities</option>
              <option value="Normal">Normal</option>
              <option value="Urgent">Urgent</option>
              <option value="STAT">STAT</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white text-slate-700"
            >
              <option value="All">All Status</option>
              <option value="Pending">Pending</option>
              <option value="Scheduled">Scheduled</option>
              <option value="Confirmed">Confirmed</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Payment Status</label>
            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white text-slate-700"
            >
              <option value="All">All Payment Status</option>
              <option value="Paid">Paid</option>
              <option value="Not Paid">Not Paid</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Search by Phone Number</label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={phoneSearch}
                onChange={(e) => setPhoneSearch(e.target.value)}
                placeholder="Enter phone number"
                className="w-full border border-slate-200 rounded-xl pl-3 pr-8 py-2 text-slate-700"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 5 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {summaryCards.map((card) => (
          <div
            key={card.label}
            className={`${card.cardBg} border border-slate-200/80 rounded-2xl p-4 flex items-center gap-4 shadow-2xs`}
          >
            <div className={`w-11 h-11 rounded-full ${card.circleBg} flex items-center justify-center shrink-0`}>
              {card.icon}
            </div>
            <div>
              <div className="text-xs font-medium text-slate-600">{card.label}</div>
              <div className="text-xl font-bold text-slate-900 mt-0.5">{card.value}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Recent Imaging List Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Recent Imaging List</h2>
          <button
            onClick={() => setActiveModule('imaging')}
            className="px-3 py-1.5 rounded-lg bg-sky-50 text-sky-700 text-xs font-semibold hover:bg-sky-100 cursor-pointer"
          >
            View All
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                <th className="py-3 px-4">Patient Type</th>
                <th className="py-3 px-4">Request ID</th>
                <th className="py-3 px-4">Request Date &amp; Time</th>
                <th className="py-3 px-4">UHID</th>
                <th className="py-3 px-4">Patient Name</th>
                <th className="py-3 px-4">Phone Number</th>
                <th className="py-3 px-4">Doctor</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Schedule By</th>
                <th className="py-3 px-4">Schedule Date &amp; Time</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Payment Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {combinedRows.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                        row.patientType === 'IP'
                          ? 'bg-sky-100 text-sky-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {row.patientType}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-700">{row.requestId}</td>
                  <td className="py-3 px-4 text-slate-500">{row.requestDateTime}</td>
                  <td className="py-3 px-4 font-mono text-slate-700">{row.uhid}</td>
                  <td className="py-3 px-4 font-semibold text-slate-900">{row.patientName}</td>
                  <td className="py-3 px-4 text-slate-600">{row.phone}</td>
                  <td className="py-3 px-4 text-slate-600">{row.doctor}</td>
                  <td className="py-3 px-4 text-slate-700">{row.type}</td>
                  <td className="py-3 px-4">
                    <StatusBadge status={row.priority} />
                  </td>
                  <td className="py-3 px-4 text-slate-600">{row.scheduleBy}</td>
                  <td className="py-3 px-4 text-slate-600">{row.scheduleDateTime}</td>
                  <td className="py-3 px-4">
                    <StatusBadge status={row.status} />
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                        row.paymentStatus === 'Paid'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {row.paymentStatus}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => {
                        setSelectedPatientId(row.patientId);
                        setActiveModule('patients');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Doctor Referral Modal */}
      {referralModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">New Imaging Request</h3>
                <p className="text-xs text-slate-500">Automatically notifies Radiology department</p>
              </div>
              <button
                onClick={() => setReferralModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateReferral} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Patient</label>
                  <select
                    value={selectedPatientIdLocal}
                    onChange={(e) => setSelectedPatientIdLocal(e.target.value)}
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
                        {d.name} ({d.department})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Imaging Type</label>
                  <input
                    type="text"
                    value={examType}
                    onChange={(e) => {
                      setExamType(e.target.value);
                      setTargetDept('Radiology');
                    }}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2"
                    required
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Body Part</label>
                  <input
                    type="text"
                    value={bodyPart}
                    onChange={(e) => setBodyPart(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2"
                    required
                  />
                </div>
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
              <div>
                <label className="block font-medium text-slate-700 mb-1">Clinical Notes</label>
                <textarea
                  rows={3}
                  value={clinicalNotes}
                  onChange={(e) => setClinicalNotes(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReferralModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-sky-600 text-white font-semibold cursor-pointer"
                >
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
