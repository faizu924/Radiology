import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Clock,
  History,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useHospital } from '../context/HospitalContext';
import { StatusBadge } from '../components/StatusBadge';
import { DOCTORS, SCANNING_ROOMS, TECHNICIANS } from '../data/seedData';
import type { AppointmentStatus, PriorityLevel, ScanAppointment, ScanType } from '../types/hospital';

type ViewMode = 'table' | 'daily' | 'weekly' | 'calendar';

export const SchedulingModule: React.FC = () => {
  const {
    patients,
    requests,
    appointments,
    scheduleAppointment,
    updateAppointmentStatus,
    rescheduleAppointment,
    sendRescheduleOptionsToPatient,
    setActivePatientToken,
  } = useHospital();

  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [rescheduleTarget, setRescheduleTarget] = useState<ScanAppointment | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form state
  const [requestId, setRequestId] = useState<string | undefined>(undefined);
  const [patientId, setPatientId] = useState(patients[0]?.id || '');
  const [referringDoctor, setReferringDoctor] = useState(DOCTORS[0].name);
  const [scanType, setScanType] = useState<ScanType>('MRI');
  const [bodyPart, setBodyPart] = useState('Left Knee');
  const [clinicalNotes, setClinicalNotes] = useState('');
  const [priority, setPriority] = useState<PriorityLevel>('Normal');
  const [appointmentDate, setAppointmentDate] = useState('2026-12-16');
  const [appointmentTime, setAppointmentTime] = useState('16:00');
  const [assignedTechnician, setAssignedTechnician] = useState(TECHNICIANS[0].name);
  const [scanRoom, setScanRoom] = useState(SCANNING_ROOMS[0].name);
  const [prepInstructions, setPrepInstructions] = useState('Remove all metallic items.');

  // Reschedule state
  const [resDate, setResDate] = useState('2026-12-16');
  const [resTime, setResTime] = useState('17:00');
  const [resRoom, setResRoom] = useState(SCANNING_ROOMS[0].name);
  const [resTech, setResTech] = useState(TECHNICIANS[0].name);
  const [resReason, setResReason] = useState('Patient Unavailable');
  const [slotPreference, setSlotPreference] = useState<'Earliest Available' | 'Same Day' | 'Next Available Day' | 'Custom'>('Earliest Available');
  const [selectedSlotKeys, setSelectedSlotKeys] = useState<string[]>([]);
  const [sentToken, setSentToken] = useState<string | null>(null);
  const [historyTarget, setHistoryTarget] = useState<ScanAppointment | null>(null);

  // Automatic Available Slot Detection
  const suggestedSlots = useMemo(() => {
    if (!rescheduleTarget) return [];
    const compatibleRooms = SCANNING_ROOMS.filter(
      (r) => r.modality === rescheduleTarget.scanType && r.status === 'Available'
    );
    const availableTechs = TECHNICIANS.filter(
      (t) => t.department === 'Radiology' && t.available
    );
    const candidateDates =
      slotPreference === 'Same Day'
        ? [rescheduleTarget.appointmentDate]
        : slotPreference === 'Next Available Day'
        ? ['2026-12-17', '2026-12-18']
        : slotPreference === 'Custom'
        ? [resDate]
        : ['2026-12-16', '2026-12-17', '2026-12-18'];
    const candidateTimes = ['09:00', '10:30', '12:00', '14:00', '15:30', '17:00'];

    const slots: { date: string; time: string; room: string; tech: string }[] = [];
    for (const d of candidateDates) {
      for (const t of candidateTimes) {
        for (const rm of compatibleRooms) {
          const roomBusy = appointments.some(
            (a) =>
              a.id !== rescheduleTarget.id &&
              a.status !== 'Cancelled' &&
              a.scanRoom === rm.name &&
              a.appointmentDate === d &&
              a.appointmentTime === t
          );
          if (roomBusy) continue;
          const freeTech = availableTechs.find(
            (tc) =>
              !appointments.some(
                (a) =>
                  a.id !== rescheduleTarget.id &&
                  a.status !== 'Cancelled' &&
                  a.assignedTechnician === tc.name &&
                  a.appointmentDate === d &&
                  a.appointmentTime === t
              )
          );
          if (freeTech) {
            slots.push({ date: d, time: t, room: rm.name, tech: freeTech.name });
            if (slots.length >= 4) return slots;
          }
        }
      }
    }
    return slots;
  }, [rescheduleTarget, slotPreference, resDate, appointments]);

  // Dynamic Dashboard Statistics
  const schedStats = useMemo(() => {
    const todayStr = '2026-12-16';
    const todaysAppointments = appointments.filter((a) => a.appointmentDate === todayStr).length;
    const availableMachines = SCANNING_ROOMS.filter((r) => r.status === 'Available').length;
    const waitingPatients = appointments.filter(
      (a) => a.status === 'Waiting' || a.status === 'Checked In' || a.status === 'Arrived'
    ).length;
    const completedScans = appointments.filter((a) => a.status === 'Completed').length;
    const cancelledAppointments = appointments.filter((a) => a.status === 'Cancelled').length;
    return {
      todaysAppointments,
      availableMachines,
      waitingPatients,
      completedScans,
      cancelledAppointments,
    };
  }, [appointments]);

  const pendingRadiologyRequests = requests.filter(
    (r) => r.targetDepartment === 'Radiology' && (r.status === 'New' || r.status === 'Accepted')
  );

  const filteredAppointments = useMemo(() => {
    return appointments.filter((a) => {
      const matchesSearch =
        a.patientName.toLowerCase().includes(search.toLowerCase()) ||
        a.uhid.toLowerCase().includes(search.toLowerCase()) ||
        a.scanRoom.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === 'All' || a.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [appointments, search, statusFilter]);

  const openFromRequest = (reqId: string) => {
    const req = requests.find((r) => r.id === reqId);
    if (!req) return;
    setRequestId(req.id);
    setPatientId(req.patientId);
    setReferringDoctor(req.referringDoctor);
    const matchedType = (['X-ray', 'CT Scan', 'MRI', 'Ultrasound'].find((t) =>
      req.examinationType.toLowerCase().includes(t.toLowerCase())
    ) || 'MRI') as ScanType;
    setScanType(matchedType);
    setBodyPart(req.bodyPart || '');
    setClinicalNotes(req.clinicalNotes);
    setPriority(req.priority);
    const matchingRoom = SCANNING_ROOMS.find((rm) => rm.modality === matchedType);
    if (matchingRoom) setScanRoom(matchingRoom.name);
    setErrorMsg(null);
    setModalOpen(true);
  };

  const handleScheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const patient = patients.find((p) => p.id === patientId);
    if (!patient) return;

    const result = scheduleAppointment({
      requestId,
      patientId: patient.id,
      patientName: patient.name,
      uhid: patient.uhid,
      phone: patient.phone,
      referringDoctor,
      department: DOCTORS.find((d) => d.name === referringDoctor)?.department || 'General',
      scanType,
      bodyPart,
      clinicalNotes,
      priority,
      appointmentDate,
      appointmentTime,
      assignedTechnician,
      scanRoom,
      preparationInstructions: prepInstructions,
    });

    if (!result.ok) {
      setErrorMsg(result.error || 'Scheduling conflict.');
      return;
    }

    setRequestId(undefined);
    setModalOpen(false);
  };

  const handleRescheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget) return;

    setErrorMsg(null);
    const res = rescheduleAppointment(
      rescheduleTarget.id,
      resDate,
      resTime,
      resRoom,
      resTech,
      resReason
    );
    if (!res.ok) {
      setErrorMsg(res.error || 'Conflict detected.');
      return;
    }

    setRescheduleTarget(null);
    setSelectedSlotKeys([]);
    setSentToken(null);
  };

  const handleSendToPatient = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!rescheduleTarget) return;

    const chosen = suggestedSlots
      .filter((s) => selectedSlotKeys.includes(`${s.date}|${s.time}|${s.room}`))
      .map((s, idx) => ({
        id: `opt-${idx}-${Date.now()}`,
        date: s.date,
        time: s.time,
        room: s.room,
        machine: rescheduleTarget.scanType,
        technician: s.tech,
      }));
    if (chosen.length === 0) {
      setErrorMsg('Please select at least 1 available slot to send to the patient.');
      return;
    }
    const res = sendRescheduleOptionsToPatient(rescheduleTarget.id, chosen, resReason);
    if (!res.ok) {
      setErrorMsg(res.error || 'Failed to send options.');
      return;
    }
    setErrorMsg(null);
    setRescheduleTarget(null);
    setSentToken(res.token || null);
  };

  const radiologyTechs = TECHNICIANS.filter((t) => t.department === 'Radiology');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Scan Scheduling</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage radiology appointments, room allocation, and double-booking prevention
          </p>
        </div>
        <button
          onClick={() => {
            setRequestId(undefined);
            setErrorMsg(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-xs cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Schedule New Scan
        </button>
      </div>

      {/* 5 Dashboard Statistics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {[
          { label: "Today's Appointments", value: schedStats.todaysAppointments, cls: 'text-sky-700 bg-sky-50' },
          { label: 'Available Machines', value: schedStats.availableMachines, cls: 'text-emerald-700 bg-emerald-50' },
          { label: 'Waiting Patients', value: schedStats.waitingPatients, cls: 'text-amber-700 bg-amber-50' },
          { label: 'Completed Scans', value: schedStats.completedScans, cls: 'text-indigo-700 bg-indigo-50' },
          { label: 'Cancelled Appointments', value: schedStats.cancelledAppointments, cls: 'text-rose-700 bg-rose-50' },
        ].map((s) => (
          <div key={s.label} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs">
            <div className="text-xs font-medium text-slate-500">{s.label}</div>
            <div className={`inline-block mt-1.5 px-2.5 py-0.5 rounded-lg text-lg font-bold ${s.cls}`}>
              {s.value}
            </div>
          </div>
        ))}
      </div>

      {/* Machine Availability */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs">
        <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3">
          Machine &amp; Room Availability
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {SCANNING_ROOMS.map((rm) => (
            <div key={rm.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">{rm.modality}</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-700">
                  {rm.status}
                </span>
              </div>
              <div className="font-medium text-slate-700 mt-1">{rm.name}</div>
              <div className="text-[11px] text-slate-400">{rm.location}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Pending Doctor Referrals Ready to Schedule */}
      {pendingRadiologyRequests.length > 0 && (
        <div className="bg-sky-50/70 border border-sky-200 rounded-2xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-bold text-sky-900 uppercase tracking-wider">
              Unscheduled Doctor Referrals ({pendingRadiologyRequests.length})
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {pendingRadiologyRequests.map((req) => (
              <div
                key={req.id}
                className="bg-white border border-sky-100 rounded-xl p-3.5 flex flex-col justify-between gap-2 shadow-2xs"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">{req.patientName}</span>
                    <StatusBadge status={req.priority} />
                  </div>
                  <div className="text-[11px] text-slate-500">
                    UHID: {req.uhid} • {req.referringDoctor}
                  </div>
                  <div className="text-xs font-medium text-slate-700 mt-1">
                    {req.examinationType} ({req.bodyPart || 'General'})
                  </div>
                </div>
                <button
                  onClick={() => openFromRequest(req.id)}
                  className="w-full py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Schedule Appointment
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter & View Switcher */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search patient, UHID, or room..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white text-slate-700"
          >
            <option value="All">All Statuses</option>
            {(
              ['Pending', 'Scheduled', 'Confirmed', 'Checked In', 'Waiting', 'Arrived', 'In Progress', 'Completed', 'Cancelled'] as AppointmentStatus[]
            ).map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="inline-flex bg-slate-100 rounded-xl p-1">
          {(
            [
              { key: 'table', label: 'Appointment Table' },
              { key: 'daily', label: 'Daily Schedule' },
              { key: 'weekly', label: 'Weekly Schedule' },
              { key: 'calendar', label: 'Calendar View' },
            ] as { key: ViewMode; label: string }[]
          ).map((v) => (
            <button
              key={v.key}
              onClick={() => setViewMode(v.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                viewMode === v.key ? 'bg-white text-sky-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content by View Mode */}
      {viewMode === 'table' && (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4">ID</th>
                  <th className="py-3 px-4">Patient &amp; UHID</th>
                  <th className="py-3 px-4">Scan &amp; Body Part</th>
                  <th className="py-3 px-4">Date &amp; Time</th>
                  <th className="py-3 px-4">Room / Machine</th>
                  <th className="py-3 px-4">Technician</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredAppointments.map((apt) => (
                  <tr key={apt.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono text-slate-500">{apt.id}</td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{apt.patientName}</div>
                      <div className="text-[11px] text-slate-500">UHID: {apt.uhid}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-800">{apt.scanType}</div>
                      <div className="text-[11px] text-slate-500">{apt.bodyPart}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      <div>{apt.appointmentDate}</div>
                      <div className="text-[11px] text-slate-500">{apt.appointmentTime}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{apt.scanRoom}</td>
                    <td className="py-3 px-4 text-slate-700">{apt.assignedTechnician}</td>
                    <td className="py-3 px-4">
                      <StatusBadge status={apt.priority} />
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={apt.status} />
                    </td>
                    <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                      {apt.status === 'Scheduled' || apt.status === 'Confirmed' ? (
                        <button
                          onClick={() => updateAppointmentStatus(apt.id, 'Checked In')}
                          className="text-sky-600 hover:text-sky-800 font-medium cursor-pointer"
                        >
                          Check In
                        </button>
                      ) : apt.status === 'Checked In' || apt.status === 'Waiting' ? (
                        <button
                          onClick={() => updateAppointmentStatus(apt.id, 'In Progress')}
                          className="text-blue-600 hover:text-blue-800 font-medium cursor-pointer"
                        >
                          Start
                        </button>
                      ) : apt.status === 'In Progress' ? (
                        <button
                          onClick={() => updateAppointmentStatus(apt.id, 'Completed')}
                          className="text-emerald-600 hover:text-emerald-800 font-medium cursor-pointer"
                        >
                          Complete
                        </button>
                      ) : null}
                      {apt.status !== 'Completed' && apt.status !== 'Cancelled' && (
                        <>
                          <button
                            onClick={() => {
                              setRescheduleTarget(apt);
                              setResDate(apt.appointmentDate);
                              setResTime(apt.appointmentTime);
                              setResRoom(apt.scanRoom);
                              setResTech(apt.assignedTechnician);
                              setErrorMsg(null);
                            }}
                            className="inline-flex items-center gap-1 text-sky-600 hover:text-sky-800 font-medium cursor-pointer"
                          >
                            <RefreshCw className="w-3 h-3" />
                            Reschedule
                          </button>
                          <button
                            onClick={() => updateAppointmentStatus(apt.id, 'Cancelled')}
                            className="text-rose-600 hover:text-rose-800 font-medium cursor-pointer"
                          >
                            Cancel
                          </button>
                        </>
                      )}
                      {apt.status === 'Awaiting Patient Confirmation' && apt.pendingRescheduleToken && (
                        <button
                          onClick={() => setActivePatientToken(apt.pendingRescheduleToken!.token)}
                          className="text-amber-600 hover:text-amber-800 font-semibold cursor-pointer"
                        >
                          Open Patient Link
                        </button>
                      )}
                      <button
                        onClick={() => setHistoryTarget(apt)}
                        className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800 font-medium cursor-pointer"
                        title="Rescheduling History"
                      >
                        <History className="w-3 h-3" />
                        History
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {viewMode === 'daily' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {SCANNING_ROOMS.map((room) => {
            const roomApts = filteredAppointments.filter((a) => a.scanRoom === room.name);
            return (
              <div key={room.id} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">{room.name}</h3>
                    <p className="text-[11px] text-slate-500">{room.location}</p>
                  </div>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-sky-50 text-sky-700">
                    {roomApts.length} slots
                  </span>
                </div>
                <div className="mt-3 space-y-2.5">
                  {roomApts.length === 0 ? (
                    <p className="text-xs text-slate-400 py-4 text-center">No scans scheduled</p>
                  ) : (
                    roomApts.map((a) => (
                      <div key={a.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900 flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-sky-600" />
                            {a.appointmentTime}
                          </span>
                          <StatusBadge status={a.status} />
                        </div>
                        <div className="font-medium text-slate-800 mt-1">{a.patientName}</div>
                        <div className="text-[11px] text-slate-500">
                          {a.scanType} • {a.bodyPart} • Tech: {a.assignedTechnician}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {(viewMode === 'weekly' || viewMode === 'calendar') && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
          <div className="flex items-center gap-2 mb-4">
            <Calendar className="w-4 h-4 text-sky-600" />
            <h3 className="text-sm font-semibold text-slate-900">
              {viewMode === 'weekly' ? 'Weekly Schedule Overview' : 'December 2026 Calendar'}
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {['2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18'].map((day) => {
              const dayApts = filteredAppointments.filter((a) => a.appointmentDate === day);
              return (
                <div key={day} className="border border-slate-200 rounded-xl p-3 bg-slate-50/50">
                  <div className="text-xs font-bold text-slate-800 mb-2 pb-1.5 border-b border-slate-200">
                    {day} {day === '2026-12-16' && <span className="text-sky-600">(Today)</span>}
                  </div>
                  <div className="space-y-2">
                    {dayApts.length === 0 ? (
                      <p className="text-[11px] text-slate-400">Available</p>
                    ) : (
                      dayApts.map((a) => (
                        <div key={a.id} className="bg-white border border-slate-200 rounded-lg p-2 text-[11px]">
                          <div className="font-semibold text-slate-900">
                            {a.appointmentTime} — {a.patientName}
                          </div>
                          <div className="text-slate-500">{a.scanRoom}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Schedule New Scan Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white">
              <h3 className="text-base font-bold text-slate-900">Schedule Scan Appointment</h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleScheduleSubmit} className="p-5 space-y-4 text-xs">
              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Patient (UHID)</label>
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
                        {d.name} ({d.department})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Scan Type</label>
                  <select
                    value={scanType}
                    onChange={(e) => setScanType(e.target.value as ScanType)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white"
                  >
                    <option value="X-ray">X-ray</option>
                    <option value="CT Scan">CT Scan</option>
                    <option value="MRI">MRI</option>
                    <option value="Ultrasound">Ultrasound</option>
                  </select>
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Appointment Date</label>
                  <input
                    type="date"
                    value={appointmentDate}
                    onChange={(e) => setAppointmentDate(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2"
                    required
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Appointment Time</label>
                  <input
                    type="time"
                    value={appointmentTime}
                    onChange={(e) => setAppointmentTime(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Scan Room / Machine</label>
                  <select
                    value={scanRoom}
                    onChange={(e) => setScanRoom(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white"
                  >
                    {SCANNING_ROOMS.map((r) => (
                      <option key={r.id} value={r.name}>
                        {r.name} ({r.modality})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Assigned Technician</label>
                  <select
                    value={assignedTechnician}
                    onChange={(e) => setAssignedTechnician(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white"
                  >
                    {radiologyTechs.map((t) => (
                      <option key={t.id} value={t.name}>
                        {t.name} ({t.specialization})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Preparation Instructions</label>
                <input
                  type="text"
                  value={prepInstructions}
                  onChange={(e) => setPrepInstructions(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2"
                />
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
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold cursor-pointer"
                >
                  Confirm &amp; Notify Patient
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reschedule & Automatic Reallocation Modal */}
      {rescheduleTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Reschedule &amp; Reallocate — {rescheduleTarget.patientName}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {rescheduleTarget.id} • UHID: {rescheduleTarget.uhid} • {rescheduleTarget.scanType} ({rescheduleTarget.bodyPart})
                </p>
              </div>
              <button onClick={() => setRescheduleTarget(null)} className="text-slate-400 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {errorMsg && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Current Slot Summary */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              <div>
                <span className="text-slate-400 block">Current Date/Time</span>
                <span className="font-semibold text-slate-800">
                  {rescheduleTarget.appointmentDate} {rescheduleTarget.appointmentTime}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Current Room</span>
                <span className="font-semibold text-slate-800">{rescheduleTarget.scanRoom}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Technician</span>
                <span className="font-semibold text-slate-800">{rescheduleTarget.assignedTechnician}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Priority</span>
                <StatusBadge status={rescheduleTarget.priority} />
              </div>
            </div>

            {/* Automatic Available Slot Suggestions */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-sky-600" />
                  Available Slot Suggestions
                </span>
                <div className="inline-flex bg-slate-100 rounded-lg p-0.5">
                  {(['Earliest Available', 'Same Day', 'Next Available Day', 'Custom'] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setSlotPreference(opt)}
                      className={`px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer ${
                        slotPreference === opt ? 'bg-white text-sky-700 shadow-2xs' : 'text-slate-600'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              {suggestedSlots.length === 0 ? (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800">
                  No automatic slots found for this filter. Try Next Available Day or Custom Date.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {suggestedSlots.map((slot, i) => {
                    const key = `${slot.date}|${slot.time}|${slot.room}`;
                    const selected = selectedSlotKeys.includes(key);
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          setResDate(slot.date);
                          setResTime(slot.time);
                          setResRoom(slot.room);
                          setResTech(slot.tech);
                          setSelectedSlotKeys((prev) =>
                            prev.includes(key)
                              ? prev.filter((k) => k !== key)
                              : prev.length < 5
                              ? [...prev, key]
                              : prev
                          );
                        }}
                        className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-sky-50 border-sky-400 ring-2 ring-sky-500/20'
                            : 'bg-white border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900">
                            {slot.date} • {slot.time}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700">
                            Available
                            {selected ? 'Selected' : 'Available'}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-600 mt-1">
                          {slot.room} • Tech: {slot.tech}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {sentToken ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
                <div className="font-bold text-emerald-900">
                  Options Sent! Status: Awaiting Patient Confirmation
                </div>
                <p className="text-[11px] text-emerald-800">
                  A secure single-use confirmation link has been generated for {rescheduleTarget.patientName}.
                </p>
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setRescheduleTarget(null);
                      setSentToken(null);
                      setActivePatientToken(sentToken);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-sky-600 text-white font-semibold cursor-pointer"
                  >
                    Open Patient Selection Page →
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRescheduleTarget(null);
                      setSentToken(null);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-emerald-300 text-emerald-800 cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleRescheduleSubmit} className="space-y-3 pt-2 border-t border-slate-100">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Reason for Rescheduling</label>
                  <select
                    value={resReason}
                    onChange={(e) => setResReason(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white"
                  >
                    <option value="Patient Unavailable">Patient Unavailable</option>
                    <option value="Patient Requested New Date">Patient Requested New Date</option>
                    <option value="Patient Did Not Arrive">Patient Did Not Arrive</option>
                    <option value="Machine Maintenance">Machine Maintenance</option>
                    <option value="Technician Unavailable">Technician Unavailable</option>
                    <option value="Emergency Priority">Emergency Priority</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">New Date</label>
                    <input
                      type="date"
                      value={resDate}
                      onChange={(e) => setResDate(e.target.value)}
                      className="w-full border border-slate-200 rounded-xl px-2.5 py-2"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">New Time</label>
                    <input
                      type="time"
                      value={resTime}
                      onChange={(e) => setResTime(e.target.value)}
                      className="w-full border border-slate-200 rounded-xl px-2.5 py-2"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Room</label>
                    <select
                      value={resRoom}
                      onChange={(e) => setResRoom(e.target.value)}
                      className="w-full border border-slate-200 rounded-xl px-2.5 py-2 bg-white"
                    >
                      {SCANNING_ROOMS.map((r) => (
                        <option key={r.id} value={r.name}>{r.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Technician</label>
                    <select
                      value={resTech}
                      onChange={(e) => setResTech(e.target.value)}
                      className="w-full border border-slate-200 rounded-xl px-2.5 py-2 bg-white"
                    >
                      {radiologyTechs.map((t) => (
                        <option key={t.id} value={t.name}>{t.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setRescheduleTarget(null)}
                    className="px-4 py-2 rounded-xl border border-slate-200 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSendToPatient}
                    className="px-4 py-2 rounded-xl border border-sky-300 text-sky-700 cursor-pointer"
                  >
                    Send to Patient ({selectedSlotKeys.length})
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold cursor-pointer"
                  >
                    Confirm &amp; Reallocate
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Rescheduling History Modal */}
      {historyTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-lg p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Rescheduling History</h3>
                <p className="text-[11px] text-slate-500">
                  {historyTarget.id} • {historyTarget.patientName} (UHID: {historyTarget.uhid})
                </p>
              </div>
              <button onClick={() => setHistoryTarget(null)} className="text-slate-400 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {!historyTarget.rescheduleHistory || historyTarget.rescheduleHistory.length === 0 ? (
              <p className="text-slate-500 py-4 text-center">
                No rescheduling changes recorded for this appointment.
              </p>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {historyTarget.rescheduleHistory.map((h) => (
                  <div key={h.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <div className="flex justify-between font-semibold text-slate-900">
                      <span>Reason: {h.reason}</span>
                      <span className="text-[10px] text-slate-400">{h.timestamp}</span>
                    </div>
                    <div className="text-slate-600">
                      <span className="text-rose-600">From:</span> {h.previousDate} {h.previousTime} ({h.previousRoom}, {h.previousTechnician})
                    </div>
                    <div className="text-slate-600">
                      <span className="text-emerald-600">To:</span> {h.newDate} {h.newTime} ({h.newRoom}, {h.newTechnician})
                    </div>
                    <div className="text-[10px] text-slate-400">Changed by: {h.changedBy}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
