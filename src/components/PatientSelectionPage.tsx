import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
} from 'lucide-react';
import { useHospital } from '../context/HospitalContext';

export const PatientSelectionPage: React.FC = () => {
  const {
    appointments,
    activePatientToken,
    setActivePatientToken,
    confirmPatientRescheduleSlot,
    requestAlternativeTime,
  } = useHospital();

  const apt = appointments.find(
    (a) => a.pendingRescheduleToken?.token === activePatientToken
  );

  const [selectedSlotId, setSelectedSlotId] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedRef, setConfirmedRef] = useState<string | null>(null);
  const [altRequested, setAltRequested] = useState(false);

  // Alternative time request state
  const [showAltForm, setShowAltForm] = useState(false);
  const [prefDate, setPrefDate] = useState('2026-12-18');
  const [prefPeriod, setPrefPeriod] = useState<'Morning' | 'Afternoon'>('Morning');
  const [prefNotes, setPrefNotes] = useState('');

  if (!apt || !apt.pendingRescheduleToken) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-md w-full text-center space-y-3 shadow-sm">
          <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
          <h2 className="text-base font-bold text-slate-900">Link Invalid or Expired</h2>
          <p className="text-xs text-slate-500">
            This appointment selection link is no longer valid. Please contact BloomLife Hospital reception.
          </p>
          <button
            onClick={() => setActivePatientToken(null)}
            className="px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold cursor-pointer"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const tokenData = apt.pendingRescheduleToken;
  const selectedSlot = tokenData.options.find((o) => o.id === selectedSlotId);

  const handleConfirm = () => {
    if (!selectedSlotId) {
      setErrorMsg('Please select one available appointment slot.');
      return;
    }
    setErrorMsg(null);
    const res = confirmPatientRescheduleSlot(tokenData.token, selectedSlotId);
    if (!res.ok) {
      setErrorMsg(res.error || 'Unable to confirm slot.');
      return;
    }
    setConfirmedRef(res.confirmationRef || 'CONFIRMED');
  };

  const handleAltSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    requestAlternativeTime(tokenData.token, prefDate, prefPeriod, prefNotes);
    setAltRequested(true);
  };

  return (
    <div className="min-h-screen bg-[#F7F9FC] py-8 px-4">
      <div className="max-w-3xl mx-auto space-y-5">
        {/* Header */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between shadow-2xs">
          <div className="flex h-12 w-[180px] flex-col items-center justify-center">
            <img
              src="/bloomlife-logo.png"
              alt="BloomLife Hospital"
              className="h-9 w-full object-contain"
            />
            <span className="mt-0.5 translate-x-2 whitespace-nowrap text-[11px] font-bold uppercase leading-none tracking-[0.18em] text-slate-600">
              Radiology Portal
            </span>
          </div>
          <button
            onClick={() => setActivePatientToken(null)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Staff View
          </button>
        </div>

        {/* Success Screen */}
        {confirmedRef ? (
          <div className="bg-white border border-emerald-200 rounded-2xl p-8 text-center space-y-4 shadow-sm">
            <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">Appointment Confirmed!</h1>
            <p className="text-xs text-slate-600 max-w-md mx-auto">
              Your radiology appointment has been rescheduled and confirmed. The radiology team has been notified.
            </p>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 max-w-md mx-auto text-xs space-y-1.5 text-left">
              <div className="flex justify-between">
                <span className="text-slate-500">Confirmation Ref:</span>
                <span className="font-mono font-bold text-emerald-700">{confirmedRef}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Patient:</span>
                <span className="font-semibold text-slate-900">{apt.patientName} ({apt.uhid})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">New Date &amp; Time:</span>
                <span className="font-semibold text-slate-900">
                  {apt.appointmentDate} at {apt.appointmentTime}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Room:</span>
                <span className="font-semibold text-slate-900">{apt.scanRoom}</span>
              </div>
            </div>
            <button
              onClick={() => setActivePatientToken(null)}
              className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer"
            >
              Return to Hospital Dashboard
            </button>
          </div>
        ) : altRequested ? (
          <div className="bg-white border border-sky-200 rounded-2xl p-8 text-center space-y-3 shadow-sm">
            <h1 className="text-lg font-bold text-slate-900">Alternative Time Request Sent</h1>
            <p className="text-xs text-slate-600">
              Our reception team has received your preference ({prefDate}, {prefPeriod}) and will send new available slots shortly.
            </p>
            <button
              onClick={() => setActivePatientToken(null)}
              className="px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold cursor-pointer"
            >
              Return to Dashboard
            </button>
          </div>
        ) : (
          <>
            {/* Appointment Details */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-2xs text-xs">
              <h2 className="text-sm font-bold text-slate-900">Appointment Details</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <span className="text-slate-400 block">Patient Name</span>
                  <span className="font-semibold text-slate-900">{apt.patientName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">UHID</span>
                  <span className="font-mono font-semibold text-slate-900">{apt.uhid}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Appointment ID</span>
                  <span className="font-mono font-semibold text-slate-900">{apt.id}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Scan Type &amp; Body Part</span>
                  <span className="font-semibold text-slate-900">
                    {apt.scanType} — {apt.bodyPart}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Referring Doctor</span>
                  <span className="font-semibold text-slate-900">{apt.referringDoctor}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Rescheduling Reason</span>
                  <span className="font-semibold text-amber-700">{tokenData.reason}</span>
                </div>
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Available Appointment Slots */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-2xs text-xs">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Select Your Preferred Appointment Slot</h2>
                <p className="text-slate-500 mt-0.5">Choose one available time slot below and confirm.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {tokenData.options.map((slot) => {
                  const active = selectedSlotId === slot.id;
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => setSelectedSlotId(slot.id)}
                      className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                        active
                          ? 'bg-sky-50 border-sky-500 ring-2 ring-sky-500/20'
                          : 'bg-white border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900 flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-sky-600" />
                          {slot.date}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700">
                          Available
                        </span>
                      </div>
                      <div className="text-slate-700 font-semibold mt-1.5 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {slot.time}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {slot.room} ({slot.machine})
                      </div>
                    </button>
                  );
                })}
              </div>

              {selectedSlot && (
                <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-200 text-sky-900">
                  <span className="font-semibold">Selected: </span>
                  {selectedSlot.date} at {selectedSlot.time} in {selectedSlot.room}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAltForm((v) => !v)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  Request Different Time
                </button>
                <button
                  type="button"
                  onClick={handleConfirm}
                  className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold cursor-pointer"
                >
                  Confirm Appointment
                </button>
              </div>

              {showAltForm && (
                <form onSubmit={handleAltSubmit} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="font-bold text-slate-800">Request Alternative Date &amp; Time</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-600 mb-1">Preferred Date</label>
                      <input
                        type="date"
                        value={prefDate}
                        onChange={(e) => setPrefDate(e.target.value)}
                        className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 mb-1">Preferred Period</label>
                      <select
                        value={prefPeriod}
                        onChange={(e) => setPrefPeriod(e.target.value as 'Morning' | 'Afternoon')}
                        className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white"
                      >
                        <option value="Morning">Morning (09:00 AM - 12:30 PM)</option>
                        <option value="Afternoon">Afternoon (02:00 PM - 05:30 PM)</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-slate-600 mb-1">Preferred Time Range / Notes</label>
                    <input
                      type="text"
                      value={prefNotes}
                      onChange={(e) => setPrefNotes(e.target.value)}
                      placeholder="e.g. Between 3:00 PM and 4:30 PM"
                      className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold cursor-pointer"
                  >
                    Submit Time Request
                  </button>
                </form>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
