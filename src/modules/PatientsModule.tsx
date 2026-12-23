import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  Calendar,
  CalendarCheck,
  Clock,
  Download,
  FileText,
  FlaskConical,
  History,
  Image as ImageIcon,
  Phone,
  Plus,
  Search,
  Stethoscope,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { useHospital } from '../context/HospitalContext';
import { StatusBadge } from '../components/StatusBadge';
import { DOCTORS } from '../data/seedData';
import type { MedicalReport, Patient } from '../types/hospital';

type PatientTab =
  | 'overview'
  | 'medical_history'
  | 'imaging'
  | 'laboratory'
  | 'appointments'
  | 'reports';

export const PatientsModule: React.FC = () => {
  const {
    patients,
    requests,
    appointments,
    imagingRecords,
    labRequests,
    reports,
    notifications,
    updatePatientContact,
    addPatient,
    currentUser,
  } = useHospital();

  const [search, setSearch] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [activeTab, setActiveTab] = useState<PatientTab>('overview');
  const [editPhone, setEditPhone] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [savedBanner, setSavedBanner] = useState(false);

  // Add New Patient Modal State
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newUhid, setNewUhid] = useState(
    `123${Math.floor(50 + Math.random() * 49)}-${Math.floor(1 + Math.random() * 9)}`
  );
  const [newAge, setNewAge] = useState('32');
  const [newGender, setNewGender] = useState<'Male' | 'Female' | 'Other'>('Female');
  const [newPhone, setNewPhone] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [newDoctor, setNewDoctor] = useState(DOCTORS[0].name);

  // Dynamic Summary Card Metrics
  const summaryStats = useMemo(() => {
    const totalPatients = patients.length;
    const upcomingAppointments = appointments.filter((a) =>
      ['Pending', 'Scheduled', 'Confirmed', 'Arrived'].includes(a.status)
    ).length;
    const reportsPending = reports.filter(
      (r) => r.verificationStatus === 'Draft' || r.verificationStatus === 'Awaiting Verification'
    ).length;
    return { totalPatients, upcomingAppointments, reportsPending };
  }, [patients, appointments, reports]);

  const filtered = useMemo(() => {
    return patients.filter(
      (p) =>
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.uhid.toLowerCase().includes(search.toLowerCase()) ||
        p.phone.toLowerCase().includes(search.toLowerCase())
    );
  }, [patients, search]);

  const openPatient = (p: Patient) => {
    setSelectedPatient(p);
    setEditPhone(p.phone);
    setEditAddress(p.address);
    setActiveTab('overview');
    setSavedBanner(false);
  };

  const handleCreatePatient = (e: React.FormEvent) => {
    e.preventDefault();
    const doc = DOCTORS.find((d) => d.name === newDoctor);
    addPatient({
      name: newName,
      uhid: newUhid,
      age: Number(newAge) || 30,
      gender: newGender,
      phone: newPhone,
      address: newAddress || 'Bengaluru',
      referringDoctor: newDoctor,
      department: doc?.department || 'General',
    });
    setNewName('');
    setNewPhone('');
    setNewAddress('');
    setNewUhid(
      `123${Math.floor(50 + Math.random() * 49)}-${Math.floor(1 + Math.random() * 9)}`
    );
    setCreateOpen(false);
  };

  const downloadReportPdf = (r: MedicalReport) => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text('BLOOMLIFE HOSPITAL - DIAGNOSTIC REPORT', 14, 18);
    doc.setFontSize(10);
    doc.text(`Report ID: ${r.id}   |   UHID: ${r.uhid}`, 14, 28);
    doc.text(`Patient: ${r.patientName}   |   Doctor: ${r.doctorName}`, 14, 35);
    doc.text(`Examination: ${r.examinationType}   |   Status: ${r.verificationStatus}`, 14, 42);
    doc.line(14, 46, 196, 46);
    doc.setFontSize(11);
    doc.text('Findings:', 14, 55);
    doc.setFontSize(10);
    doc.text(doc.splitTextToSize(r.findings, 180), 14, 62);
    doc.setFontSize(11);
    doc.text('Impression:', 14, 105);
    doc.setFontSize(10);
    doc.text(doc.splitTextToSize(r.impression, 180), 14, 112);
    doc.save(`${r.id}_${r.uhid}.pdf`);
  };

  const canEditContact =
    currentUser.role === 'Administrator' ||
    currentUser.role === 'Radiology Staff' ||
    currentUser.role === 'Laboratory Staff';

  if (selectedPatient) {
    const pRequests = requests.filter((r) => r.patientId === selectedPatient.id);
    const pImaging = imagingRecords.filter((i) => i.patientId === selectedPatient.id);
    const pLabs = labRequests.filter((l) => l.patientId === selectedPatient.id);
    const pApts = appointments.filter((a) => a.patientId === selectedPatient.id);
    const pReports = reports.filter((r) => r.patientId === selectedPatient.id);
    const pAlerts = notifications.filter((n) => n.uhid === selectedPatient.uhid);

    // Chronological Medical History Timeline
    const timelineEvents = [
      ...pImaging.map((i) => ({
        id: `tl-${i.id}`,
        date: i.scanDate,
        type: 'Imaging',
        title: `${i.scanType} — ${i.bodyPart}`,
        detail: `Technician: ${i.technician} • ${i.imageStatus}`,
      })),
      ...pLabs.map((l) => ({
        id: `tl-${l.id}`,
        date: l.requestDate,
        type: 'Laboratory',
        title: l.testName,
        detail: `${l.category} • ${l.status}`,
      })),
      ...pApts.map((a) => ({
        id: `tl-${a.id}`,
        date: a.appointmentDate,
        type: 'Appointment',
        title: `${a.scanType} (${a.scanRoom})`,
        detail: `${a.appointmentTime} • ${a.status}`,
      })),
      ...pReports.map((r) => ({
        id: `tl-${r.id}`,
        date: r.reportDate,
        type: 'Report',
        title: `${r.examinationType} (${r.id})`,
        detail: `${r.verificationStatus} • ${r.reportingSpecialist}`,
      })),
    ].sort((a, b) => b.date.localeCompare(a.date));

    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSelectedPatient(null)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Patients
          </button>
          <div>
            <h1 className="text-xl font-bold text-slate-900">{selectedPatient.name}</h1>
            <p className="text-xs text-slate-500">
              UHID: {selectedPatient.uhid} • {selectedPatient.age} yrs, {selectedPatient.gender} •{' '}
              {selectedPatient.department}
            </p>
          </div>
        </div>

        {/* 6 Tabs */}
        <div className="bg-white border border-slate-200 rounded-2xl p-1.5 inline-flex flex-wrap gap-1 shadow-2xs">
          {(
            [
              { key: 'overview', label: 'Overview', icon: <UserCheck className="w-3.5 h-3.5" /> },
              {
                key: 'medical_history',
                label: `Medical History (${timelineEvents.length})`,
                icon: <History className="w-3.5 h-3.5" />,
              },
              {
                key: 'imaging',
                label: `Imaging History (${pImaging.length})`,
                icon: <ImageIcon className="w-3.5 h-3.5" />,
              },
              {
                key: 'laboratory',
                label: `Laboratory History (${pLabs.length})`,
                icon: <FlaskConical className="w-3.5 h-3.5" />,
              },
              {
                key: 'appointments',
                label: `Appointments (${pApts.length})`,
                icon: <Calendar className="w-3.5 h-3.5" />,
              },
              {
                key: 'reports',
                label: `Reports (${pReports.length})`,
                icon: <FileText className="w-3.5 h-3.5" />,
              },
            ] as { key: PatientTab; label: string; icon: React.ReactNode }[]
          ).map((t) => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer ${
                activeTab === t.key ? 'bg-sky-100 text-sky-800' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>

        {activeTab === 'overview' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Advanced Patient Profile */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 text-xs shadow-2xs">
                <h2 className="text-sm font-bold text-slate-900">Patient Profile</h2>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-slate-500 block">UHID</span>
                    <span className="font-mono font-semibold text-slate-900">
                      {selectedPatient.uhid}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Referring Doctor</span>
                    <span className="font-semibold text-slate-900">
                      {selectedPatient.referringDoctor}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Department</span>
                    <span className="text-slate-800">{selectedPatient.department}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Registered Date</span>
                    <span className="text-slate-800">{selectedPatient.createdAt}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Emergency Contact</span>
                    <span className="text-slate-800 font-medium">+91 99887 76655</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Relevant Medical History</span>
                    <span className="text-slate-800">No known drug allergies</span>
                  </div>
                </div>
              </div>

              {/* Editable Contact Details */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 text-xs shadow-2xs">
                <h2 className="text-sm font-bold text-slate-900">Contact Details</h2>
                {savedBanner && (
                  <div className="p-2 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Contact details updated.
                  </div>
                )}
                <div>
                  <label className="block text-slate-500 mb-1">Phone Number</label>
                  <input
                    type="text"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    disabled={!canEditContact}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 disabled:bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Address</label>
                  <input
                    type="text"
                    value={editAddress}
                    onChange={(e) => setEditAddress(e.target.value)}
                    disabled={!canEditContact}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 disabled:bg-slate-50"
                  />
                </div>
                {canEditContact && (
                  <button
                    onClick={() => {
                      updatePatientContact(selectedPatient.id, editPhone, editAddress);
                      setSavedBanner(true);
                    }}
                    className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold cursor-pointer"
                  >
                    Update Contact Details
                  </button>
                )}
              </div>
            </div>

            {/* Doctor Referral Tracking & Patient Alerts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 text-xs shadow-2xs">
                <div className="flex items-center gap-2">
                  <Stethoscope className="w-4 h-4 text-sky-600" />
                  <h2 className="text-sm font-bold text-slate-900">Doctor Referral Tracking</h2>
                </div>
                {pRequests.length === 0 ? (
                  <p className="text-slate-500">No active doctor referrals.</p>
                ) : (
                  <div className="space-y-2">
                    {pRequests.map((req) => (
                      <div
                        key={req.id}
                        className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between"
                      >
                        <div>
                          <div className="font-semibold text-slate-900">
                            {req.examinationType} {req.bodyPart ? `(${req.bodyPart})` : ''}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {req.referringDoctor} • {req.createdAt}
                          </div>
                        </div>
                        <StatusBadge status={req.status} />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 text-xs shadow-2xs">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-amber-600" />
                  <h2 className="text-sm font-bold text-slate-900">Patient Alerts</h2>
                </div>
                {pAlerts.length === 0 ? (
                  <p className="text-slate-500">No alerts for this patient.</p>
                ) : (
                  <div className="space-y-2">
                    {pAlerts.map((al) => (
                      <div
                        key={al.id}
                        className={`p-3 rounded-xl border ${
                          al.urgent
                            ? 'bg-rose-50/70 border-rose-200 text-rose-900'
                            : 'bg-sky-50/50 border-sky-100 text-slate-800'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold flex items-center gap-1">
                            {al.urgent && <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />}
                            {al.title}
                          </span>
                          <span className="text-[10px] text-slate-500">{al.timestamp}</span>
                        </div>
                        <p className="text-[11px] text-slate-600 mt-1">{al.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'medical_history' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-4 text-xs">
            <h2 className="text-sm font-bold text-slate-900">Patient Medical History Timeline</h2>
            {timelineEvents.length === 0 ? (
              <p className="text-slate-500">No medical history events recorded.</p>
            ) : (
              <div className="space-y-3 border-l-2 border-sky-200 pl-4 ml-2">
                {timelineEvents.map((ev) => (
                  <div key={ev.id} className="relative bg-slate-50 border border-slate-100 rounded-xl p-3">
                    <span className="w-2.5 h-2.5 rounded-full bg-sky-500 absolute -left-[22px] top-4 ring-4 ring-white" />
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-sky-700 uppercase">
                        {ev.type}
                      </span>
                      <span className="text-[11px] text-slate-400">{ev.date}</span>
                    </div>
                    <div className="font-bold text-slate-900 mt-0.5">{ev.title}</div>
                    <div className="text-slate-600 mt-0.5">{ev.detail}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'imaging' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-3 text-xs">
            {pImaging.length === 0 ? (
              <p className="text-slate-500">No imaging records found.</p>
            ) : (
              pImaging.map((i) => (
                <div
                  key={i.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100"
                >
                  <div>
                    <div className="font-bold text-slate-900">
                      {i.scanType} — {i.bodyPart}
                    </div>
                    <div className="text-slate-500">
                      {i.scanDate} • Tech: {i.technician}
                    </div>
                  </div>
                  <StatusBadge status={i.imageStatus} />
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'laboratory' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-3 text-xs">
            {pLabs.length === 0 ? (
              <p className="text-slate-500">No laboratory tests found.</p>
            ) : (
              pLabs.map((l) => (
                <div
                  key={l.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100"
                >
                  <div>
                    <div className="font-bold text-slate-900">{l.testName}</div>
                    <div className="text-slate-500">
                      {l.category} • {l.requestDate}
                    </div>
                  </div>
                  <StatusBadge status={l.status} />
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'appointments' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-3 text-xs">
            <h2 className="text-sm font-bold text-slate-900">Patient Appointment Tracking</h2>
            {pApts.length === 0 ? (
              <p className="text-slate-500">No appointments found.</p>
            ) : (
              pApts.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100"
                >
                  <div>
                    <div className="font-bold text-slate-900">
                      {a.scanType} ({a.bodyPart})
                    </div>
                    <div className="text-slate-500">
                      {a.appointmentDate} at {a.appointmentTime} • {a.scanRoom}
                    </div>
                  </div>
                  <StatusBadge status={a.status} />
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'reports' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-3 text-xs">
            <h2 className="text-sm font-bold text-slate-900">Authorized Reports &amp; Results</h2>
            {pReports.length === 0 ? (
              <p className="text-slate-500">No diagnostic reports found.</p>
            ) : (
              pReports.map((r) => (
                <div
                  key={r.id}
                  className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">
                      {r.examinationType} ({r.id})
                    </span>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={r.verificationStatus} />
                      <button
                        onClick={() => downloadReportPdf(r)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-semibold cursor-pointer"
                      >
                        <Download className="w-3 h-3" />
                        PDF
                      </button>
                    </div>
                  </div>
                  <p className="text-slate-600">{r.impression}</p>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Patient Management</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Search referred patients by Name, UHID, or Phone and inspect complete diagnostic history
          </p>
        </div>
        <button
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-xs cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add New Patient
        </button>
      </div>

      {/* 3 New Dashboard Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center gap-4 shadow-2xs">
          <div className="w-11 h-11 rounded-xl bg-sky-50 flex items-center justify-center text-sky-600">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Total Patients</div>
            <div className="text-2xl font-bold text-slate-900">{summaryStats.totalPatients}</div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center gap-4 shadow-2xs">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
            <CalendarCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Upcoming Appointments</div>
            <div className="text-2xl font-bold text-slate-900">
              {summaryStats.upcomingAppointments}
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center gap-4 shadow-2xs">
          <div className="w-11 h-11 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Reports Pending</div>
            <div className="text-2xl font-bold text-slate-900">{summaryStats.reportsPending}</div>
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Patient Name, UHID, or Phone..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl"
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">UHID</th>
                <th className="py-3 px-4">Patient Name</th>
                <th className="py-3 px-4">Age / Gender</th>
                <th className="py-3 px-4">Phone</th>
                <th className="py-3 px-4">Referring Doctor</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-mono font-semibold text-sky-700">{p.uhid}</td>
                  <td className="py-3 px-4 font-semibold text-slate-900">{p.name}</td>
                  <td className="py-3 px-4 text-slate-600">
                    {p.age} yrs / {p.gender}
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Phone className="w-3 h-3 text-slate-400" />
                      {p.phone}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    {p.referringDoctor} ({p.department})
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => openPatient(p)}
                      className="text-sky-600 hover:text-sky-800 font-semibold cursor-pointer"
                    >
                      View Profile →
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add New Patient Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-lg p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Register New Patient</h3>
              <button onClick={() => setCreateOpen(false)} className="text-slate-400 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreatePatient} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Patient Name *</label>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Emma Wilson"
                    className="w-full border border-slate-200 rounded-xl px-3 py-2"
                    required
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">UHID *</label>
                  <input
                    type="text"
                    value={newUhid}
                    onChange={(e) => setNewUhid(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 font-mono"
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Age *</label>
                  <input
                    type="number"
                    value={newAge}
                    onChange={(e) => setNewAge(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2"
                    required
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Gender *</label>
                  <select
                    value={newGender}
                    onChange={(e) => setNewGender(e.target.value as 'Male' | 'Female' | 'Other')}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Phone *</label>
                  <input
                    type="text"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full border border-slate-200 rounded-xl px-3 py-2"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Referring Doctor</label>
                <select
                  value={newDoctor}
                  onChange={(e) => setNewDoctor(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white"
                >
                  {DOCTORS.map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.name} ({d.department})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Address</label>
                <input
                  type="text"
                  value={newAddress}
                  onChange={(e) => setNewAddress(e.target.value)}
                  placeholder="Patient address"
                  className="w-full border border-slate-200 rounded-xl px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold cursor-pointer"
                >
                  Create Patient
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
