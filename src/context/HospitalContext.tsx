import React, { createContext, useContext, useEffect, useState } from 'react';
import type {
  AppointmentStatus,
  AuditLog,
  ExaminationRequest,
  HospitalNotification,
  ImagingRecord,
  LabResultParameter,
  LabStatus,
  LaboratoryRequest,
  MedicalReport,
  ModuleKey,
  NotificationCategory,
  Patient,
  ReportStatus,
  RescheduleSlotOption,
  ScanAppointment,
  User,
} from '../types/hospital';
import {
  DEMO_USERS,
  INITIAL_APPOINTMENTS,
  INITIAL_AUDIT_LOGS,
  INITIAL_IMAGING_RECORDS,
  INITIAL_LAB_REQUESTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PATIENTS,
  INITIAL_REPORTS,
  INITIAL_REQUESTS,
  SCANNING_ROOMS,
} from '../data/seedData';

interface HospitalContextType {
  currentUser: User;
  setCurrentUser: (user: User) => void;
  activeModule: ModuleKey;
  setActiveModule: (module: ModuleKey) => void;
  selectedPatientId: string | null;
  setSelectedPatientId: (id: string | null) => void;
  activePatientToken: string | null;
  setActivePatientToken: (token: string | null) => void;

  patients: Patient[];
  requests: ExaminationRequest[];
  appointments: ScanAppointment[];
  imagingRecords: ImagingRecord[];
  labRequests: LaboratoryRequest[];
  reports: MedicalReport[];
  notifications: HospitalNotification[];
  auditLogs: AuditLog[];

  // Workflow Actions
  createDoctorReferral: (
    data: Omit<ExaminationRequest, 'id' | 'status' | 'createdAt'>
  ) => ExaminationRequest;
  acceptExaminationRequest: (requestId: string) => void;
  scheduleAppointment: (
    data: Omit<ScanAppointment, 'id' | 'createdAt' | 'status'> & { status?: AppointmentStatus }
  ) => { ok: boolean; error?: string; appointment?: ScanAppointment };
  updateAppointmentStatus: (appointmentId: string, status: AppointmentStatus) => void;
  rescheduleAppointment: (
    appointmentId: string,
    date: string,
    time: string,
    scanRoom: string,
    technician?: string,
    reason?: string
  ) => { ok: boolean; error?: string };
  sendRescheduleOptionsToPatient: (
    appointmentId: string,
    options: RescheduleSlotOption[],
    reason: string
  ) => { ok: boolean; token?: string; error?: string };
  confirmPatientRescheduleSlot: (
    token: string,
    slotId: string
  ) => { ok: boolean; confirmationRef?: string; error?: string };
  requestAlternativeTime: (
    token: string,
    preferredDate: string,
    period: 'Morning' | 'Afternoon',
    notes: string
  ) => void;

  addImagingRecord: (
    data: Omit<ImagingRecord, 'id' | 'uploadedDate'>
  ) => ImagingRecord;
  updateImageStatus: (imageId: string, status: ImagingRecord['imageStatus']) => void;

  createLabRequest: (
    data: Omit<LaboratoryRequest, 'id' | 'requestDate' | 'status' | 'results'>
  ) => LaboratoryRequest;
  updateLabStatus: (labId: string, status: LabStatus, sampleId?: string) => void;
  saveLabResults: (labId: string, results: LabResultParameter[], verify?: boolean) => void;

  createOrUpdateReport: (
    data: Omit<MedicalReport, 'id' | 'reportDate'> & { id?: string }
  ) => MedicalReport;
  updateReportStatus: (reportId: string, status: ReportStatus) => void;

  updatePatientContact: (patientId: string, phone: string, address: string) => void;
  addPatient: (data: Omit<Patient, 'id' | 'createdAt'>) => Patient;

  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  addNotification: (
    category: NotificationCategory,
    title: string,
    message: string,
    targetModule: ModuleKey,
    options?: {
      patientNotificationText?: string;
      relatedId?: string;
      uhid?: string;
      urgent?: boolean;
    }
  ) => void;

  resetDemoData: () => void;
}

const HospitalContext = createContext<HospitalContextType | undefined>(undefined);

const STORAGE_KEY = 'bloomlife_rad_lab_v1';

const nowStamp = () => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
};

export const HospitalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User>(DEMO_USERS[0]);
  const [activeModule, setActiveModule] = useState<ModuleKey>('dashboard');
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [activePatientToken, setActivePatientToken] = useState<string | null>(null);

  const loadInitial = <T,>(key: string, fallback: T): T => {
    try {
      const raw = localStorage.getItem(`${STORAGE_KEY}_${key}`);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  };

  const [patients, setPatients] = useState<Patient[]>(() => loadInitial('patients', INITIAL_PATIENTS));
  const [requests, setRequests] = useState<ExaminationRequest[]>(() =>
    loadInitial('requests', INITIAL_REQUESTS)
  );
  const [appointments, setAppointments] = useState<ScanAppointment[]>(() =>
    loadInitial('appointments', INITIAL_APPOINTMENTS)
  );
  const [imagingRecords, setImagingRecords] = useState<ImagingRecord[]>(() =>
    loadInitial('imaging', INITIAL_IMAGING_RECORDS)
  );
  const [labRequests, setLabRequests] = useState<LaboratoryRequest[]>(() =>
    loadInitial('lab', INITIAL_LAB_REQUESTS)
  );
  const [reports, setReports] = useState<MedicalReport[]>(() => loadInitial('reports', INITIAL_REPORTS));
  const [notifications, setNotifications] = useState<HospitalNotification[]>(() =>
    loadInitial('notifications', INITIAL_NOTIFICATIONS)
  );
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(() =>
    loadInitial('audit', INITIAL_AUDIT_LOGS)
  );

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_patients`, JSON.stringify(patients));
    localStorage.setItem(`${STORAGE_KEY}_requests`, JSON.stringify(requests));
    localStorage.setItem(`${STORAGE_KEY}_appointments`, JSON.stringify(appointments));
    localStorage.setItem(`${STORAGE_KEY}_imaging`, JSON.stringify(imagingRecords));
    localStorage.setItem(`${STORAGE_KEY}_lab`, JSON.stringify(labRequests));
    localStorage.setItem(`${STORAGE_KEY}_reports`, JSON.stringify(reports));
    localStorage.setItem(`${STORAGE_KEY}_notifications`, JSON.stringify(notifications));
    localStorage.setItem(`${STORAGE_KEY}_audit`, JSON.stringify(auditLogs));
  }, [patients, requests, appointments, imagingRecords, labRequests, reports, notifications, auditLogs]);

  const logAudit = (action: string, details: string) => {
    setAuditLogs((prev) => [
      {
        id: `aud-${Date.now()}`,
        timestamp: nowStamp(),
        user: currentUser.name,
        role: currentUser.role,
        action,
        details,
      },
      ...prev,
    ]);
  };

  const addNotification: HospitalContextType['addNotification'] = (
    category,
    title,
    message,
    targetModule,
    options
  ) => {
    const newNotif: HospitalNotification = {
      id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      category,
      title,
      message,
      timestamp: nowStamp(),
      read: false,
      targetModule,
      ...options,
    };
    setNotifications((prev) => [newNotif, ...prev]);
  };

  const createDoctorReferral: HospitalContextType['createDoctorReferral'] = (data) => {
    const id = `REQ-2026-${Math.floor(104 + Math.random() * 890)}`;
    const newReq: ExaminationRequest = {
      ...data,
      id,
      status: 'New',
      createdAt: nowStamp(),
    };
    setRequests((prev) => [newReq, ...prev]);

    // Auto-create Lab Request if targetDepartment is Laboratory
    if (data.targetDepartment === 'Laboratory') {
      const labId = `LAB-${Math.floor(5010 + Math.random() * 4000)}`;
      const newLab: LaboratoryRequest = {
        id: labId,
        requestId: id,
        patientId: data.patientId,
        patientName: data.patientName,
        uhid: data.uhid,
        referringDoctor: data.referringDoctor,
        category: 'Blood Tests',
        testName: data.examinationType,
        sampleType: 'Blood / Serum',
        requestDate: nowStamp().split(' ')[0],
        assignedTechnician: 'Rohan Kulkarni',
        priority: data.priority,
        status: 'Requested',
        clinicalNotes: data.clinicalNotes,
        results: [],
      };
      setLabRequests((prev) => [newLab, ...prev]);
    }

    const isUrgent = data.priority === 'Urgent' || data.priority === 'STAT';
    addNotification(
      isUrgent
        ? 'Urgent examination'
        : data.targetDepartment === 'Radiology'
        ? 'New radiology request'
        : 'New laboratory request',
      `${isUrgent ? `[${data.priority}] ` : ''}New ${data.targetDepartment} Referral`,
      `${data.referringDoctor} requested ${data.examinationType}${
        data.bodyPart ? ` (${data.bodyPart})` : ''
      } for ${data.patientName} (UHID: ${data.uhid}).`,
      data.targetDepartment === 'Radiology' ? 'scheduling' : 'laboratory',
      {
        relatedId: id,
        uhid: data.uhid,
        urgent: isUrgent,
      }
    );
    logAudit('DOCTOR_REFERRAL_CREATED', `Created ${id} (${data.examinationType}) for UHID ${data.uhid}`);
    return newReq;
  };

  const acceptExaminationRequest = (requestId: string) => {
    setRequests((prev) =>
      prev.map((r) => (r.id === requestId ? { ...r, status: 'Accepted' } : r))
    );
    logAudit('REQUEST_ACCEPTED', `Accepted examination request ${requestId}`);
  };

  const scheduleAppointment: HospitalContextType['scheduleAppointment'] = (data) => {
    const conflict = appointments.find(
      (a) =>
        a.status !== 'Cancelled' &&
        a.scanRoom === data.scanRoom &&
        a.appointmentDate === data.appointmentDate &&
        a.appointmentTime === data.appointmentTime
    );
    if (conflict) {
      return {
        ok: false,
        error: `Double-booking prevented: ${data.scanRoom} is already booked on ${data.appointmentDate} at ${data.appointmentTime} (${conflict.patientName}).`,
      };
    }

    const id = `APT-${Math.floor(8805 + Math.random() * 1190)}`;
    const newApt: ScanAppointment = {
      ...data,
      id,
      status: data.status || 'Scheduled',
      createdAt: nowStamp(),
    };
    setAppointments((prev) => [newApt, ...prev]);

    if (data.requestId) {
      setRequests((prev) =>
        prev.map((r) => (r.id === data.requestId ? { ...r, status: 'Scheduled' } : r))
      );
    }

    const roomObj = SCANNING_ROOMS.find((rm) => rm.name === data.scanRoom);
    const location = roomObj ? roomObj.location : 'Radiology Department, Ground Floor';
    const patientMsg = `Dear ${data.patientName}, your ${data.scanType} (${data.bodyPart}) at BloomLife Hospital is scheduled for ${data.appointmentDate} at ${data.appointmentTime}. Location: ${data.scanRoom} (${location}). Prep: ${data.preparationInstructions || 'None'}.`;

    addNotification(
      'Appointment scheduled',
      `Scan Scheduled: ${data.scanType}`,
      `${data.patientName} (UHID: ${data.uhid}) scheduled in ${data.scanRoom} on ${data.appointmentDate} at ${data.appointmentTime}.`,
      'scheduling',
      {
        patientNotificationText: patientMsg,
        relatedId: id,
        uhid: data.uhid,
      }
    );
    logAudit('APPOINTMENT_SCHEDULED', `Scheduled ${id} in ${data.scanRoom} for UHID ${data.uhid}`);
    return { ok: true, appointment: newApt };
  };

  const updateAppointmentStatus = (appointmentId: string, status: AppointmentStatus) => {
    setAppointments((prev) =>
      prev.map((a) => (a.id === appointmentId ? { ...a, status } : a))
    );
    const apt = appointments.find((a) => a.id === appointmentId);
    if (apt) {
      if (status === 'Arrived') {
        addNotification(
          'Patient arrived',
          `Patient Arrived: ${apt.patientName}`,
          `${apt.patientName} (UHID: ${apt.uhid}) has arrived for ${apt.scanType} at ${apt.scanRoom}.`,
          'scheduling',
          { relatedId: appointmentId, uhid: apt.uhid }
        );
      } else if (status === 'Completed') {
        if (apt.requestId) {
          setRequests((prev) =>
            prev.map((r) => (r.id === apt.requestId ? { ...r, status: 'Completed' } : r))
          );
        }
        addNotification(
          'Scan completed',
          `Scan Completed: ${apt.scanType}`,
          `${apt.scanType} (${apt.bodyPart}) completed for ${apt.patientName}. Ready for image upload & reporting.`,
          'imaging',
          { relatedId: appointmentId, uhid: apt.uhid }
        );
      }
      logAudit('APPOINTMENT_STATUS_UPDATED', `${appointmentId} marked as ${status}`);
    }
  };

  const rescheduleAppointment: HospitalContextType['rescheduleAppointment'] = (
    appointmentId,
    date,
    time,
    scanRoom,
    technician,
    reason
  ) => {
    const apt = appointments.find((a) => a.id === appointmentId);
    if (!apt) return { ok: false, error: 'Appointment not found.' };

    const newTech = technician || apt.assignedTechnician;
    const roomConflict = appointments.find(
      (a) =>
        a.id !== appointmentId &&
        a.status !== 'Cancelled' &&
        a.scanRoom === scanRoom &&
        a.appointmentDate === date &&
        a.appointmentTime === time
    );
    if (roomConflict) {
      return {
        ok: false,
        error: `Conflict: ${scanRoom} is already booked on ${date} at ${time} (${roomConflict.patientName}).`,
      };
    }

    const techConflict = appointments.find(
      (a) =>
        a.id !== appointmentId &&
        a.status !== 'Cancelled' &&
        a.assignedTechnician === newTech &&
        a.appointmentDate === date &&
        a.appointmentTime === time
    );
    if (techConflict) {
      return {
        ok: false,
        error: `Conflict: Technician ${newTech} is already assigned on ${date} at ${time}.`,
      };
    }

    const historyEntry = {
      id: `hist-${Date.now()}`,
      previousDate: apt.appointmentDate,
      previousTime: apt.appointmentTime,
      previousRoom: apt.scanRoom,
      previousTechnician: apt.assignedTechnician,
      newDate: date,
      newTime: time,
      newRoom: scanRoom,
      newTechnician: newTech,
      reason: reason || 'Patient Requested New Date',
      changedBy: currentUser.name,
      timestamp: nowStamp(),
    };

    setAppointments((prev) =>
      prev.map((a) =>
        a.id === appointmentId
          ? {
              ...a,
              appointmentDate: date,
              appointmentTime: time,
              scanRoom,
              assignedTechnician: newTech,
              status: 'Rescheduled',
              rescheduleHistory: [historyEntry, ...(a.rescheduleHistory || [])],
            }
          : a
      )
    );

    addNotification(
      'Appointment rescheduled',
      `Appointment Rescheduled Successfully`,
      `Patient: ${apt.patientName} (UHID: ${apt.uhid}) | Scan: ${apt.scanType} ${apt.bodyPart} | Previous: ${apt.appointmentDate} ${apt.appointmentTime} → New: ${date} ${time} | Room: ${scanRoom} | Tech: ${newTech}`,
      'scheduling',
      {
        patientNotificationText: `Dear ${apt.patientName}, your ${apt.scanType} (${apt.bodyPart}) at BloomLife Hospital has been rescheduled to ${date} at ${time} in ${scanRoom} (Technician: ${newTech}).`,
        relatedId: appointmentId,
        uhid: apt.uhid,
      }
    );
    logAudit(
      'APPOINTMENT_RESCHEDULED',
      `${appointmentId} reallocated from ${apt.appointmentDate} ${apt.appointmentTime} (${apt.scanRoom}) to ${date} ${time} (${scanRoom}) — Reason: ${historyEntry.reason}`
    );
    return { ok: true };
  };

  const sendRescheduleOptionsToPatient: HospitalContextType['sendRescheduleOptionsToPatient'] = (
    appointmentId,
    options,
    reason
  ) => {
    const apt = appointments.find((a) => a.id === appointmentId);
    if (!apt) return { ok: false, error: 'Appointment not found.' };
    if (options.length === 0) return { ok: false, error: 'Please select at least 1 available slot.' };

    const token = `tok-${Date.now()}-${Math.floor(100 + Math.random() * 899)}`;
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    setAppointments((prev) =>
      prev.map((a) =>
        a.id === appointmentId
          ? {
              ...a,
              status: 'Awaiting Patient Confirmation',
              pendingRescheduleToken: {
                token,
                expiresAt,
                reason,
                options,
                used: false,
              },
            }
          : a
      )
    );

    addNotification(
      'Appointment rescheduled',
      `Reschedule Options Sent to Patient`,
      `${options.length} slot option(s) sent to ${apt.patientName} (UHID: ${apt.uhid}) for ${apt.scanType}. Status: Awaiting Patient Confirmation.`,
      'scheduling',
      {
        patientNotificationText: `Dear ${apt.patientName}, please select your preferred ${apt.scanType} time at BloomLife Hospital using your secure confirmation link.`,
        relatedId: appointmentId,
        uhid: apt.uhid,
      }
    );
    logAudit('RESCHEDULE_OPTIONS_SENT', `Sent ${options.length} slot(s) to UHID ${apt.uhid} for ${appointmentId}`);
    return { ok: true, token };
  };

  const confirmPatientRescheduleSlot: HospitalContextType['confirmPatientRescheduleSlot'] = (
    token,
    slotId
  ) => {
    const apt = appointments.find((a) => a.pendingRescheduleToken?.token === token);
    if (!apt || !apt.pendingRescheduleToken) {
      return { ok: false, error: 'Invalid or expired confirmation link.' };
    }
    if (apt.pendingRescheduleToken.used) {
      return { ok: false, error: 'This confirmation link has already been used.' };
    }
    const slot = apt.pendingRescheduleToken.options.find((o) => o.id === slotId);
    if (!slot) return { ok: false, error: 'Selected slot not found.' };

    // Re-check availability atomically
    const roomConflict = appointments.find(
      (a) =>
        a.id !== apt.id &&
        a.status !== 'Cancelled' &&
        a.scanRoom === slot.room &&
        a.appointmentDate === slot.date &&
        a.appointmentTime === slot.time
    );
    if (roomConflict) {
      return {
        ok: false,
        error: `Sorry, ${slot.room} on ${slot.date} at ${slot.time} was just booked. Please choose another slot.`,
      };
    }

    const confirmationRef = `CONF-${Math.floor(100000 + Math.random() * 899999)}`;
    const historyEntry = {
      id: `hist-${Date.now()}`,
      previousDate: apt.appointmentDate,
      previousTime: apt.appointmentTime,
      previousRoom: apt.scanRoom,
      previousTechnician: apt.assignedTechnician,
      newDate: slot.date,
      newTime: slot.time,
      newRoom: slot.room,
      newTechnician: slot.technician,
      reason: apt.pendingRescheduleToken.reason,
      changedBy: `${apt.patientName} (Patient Confirmed)`,
      timestamp: nowStamp(),
    };

    setAppointments((prev) =>
      prev.map((a) =>
        a.id === apt.id
          ? {
              ...a,
              appointmentDate: slot.date,
              appointmentTime: slot.time,
              scanRoom: slot.room,
              assignedTechnician: slot.technician,
              status: 'Rescheduled – Confirmed',
              rescheduleHistory: [historyEntry, ...(a.rescheduleHistory || [])],
              pendingRescheduleToken: {
                ...apt.pendingRescheduleToken!,
                used: true,
                confirmationRef,
              },
            }
          : a
      )
    );

    addNotification(
      'Appointment rescheduled',
      `PATIENT APPOINTMENT CONFIRMED`,
      `Patient: ${apt.patientName} | UHID: ${apt.uhid} | Scan: ${apt.scanType} – ${apt.bodyPart} | Previous: ${apt.appointmentDate} ${apt.appointmentTime} | New: ${slot.date} ${slot.time} | Room: ${slot.room} | Technician: ${slot.technician} | Status: Rescheduled – Confirmed`,
      'scheduling',
      {
        patientNotificationText: `Confirmed! Ref: ${confirmationRef}. Your ${apt.scanType} is booked for ${slot.date} at ${slot.time} in ${slot.room}.`,
        relatedId: apt.id,
        uhid: apt.uhid,
      }
    );
    logAudit('PATIENT_CONFIRMED_RESCHEDULE', `${apt.id} confirmed by patient (${confirmationRef}) -> ${slot.date} ${slot.time}`);
    return { ok: true, confirmationRef };
  };

  const requestAlternativeTime: HospitalContextType['requestAlternativeTime'] = (
    token,
    preferredDate,
    period,
    notes
  ) => {
    const apt = appointments.find((a) => a.pendingRescheduleToken?.token === token);
    if (!apt || !apt.pendingRescheduleToken) return;

    setAppointments((prev) =>
      prev.map((a) =>
        a.id === apt.id
          ? {
              ...a,
              status: 'Alternative Time Requested',
              pendingRescheduleToken: {
                ...apt.pendingRescheduleToken!,
                patientPreference: { preferredDate, period, notes },
              },
            }
          : a
      )
    );

    addNotification(
      'Appointment rescheduled',
      `Alternative Time Requested`,
      `${apt.patientName} (UHID: ${apt.uhid}) requested ${preferredDate} (${period}) for ${apt.scanType}. Notes: ${notes || 'None'}`,
      'scheduling',
      { relatedId: apt.id, uhid: apt.uhid }
    );
    logAudit('ALTERNATIVE_TIME_REQUESTED', `${apt.id} patient requested ${preferredDate} (${period})`);
  };

  const addImagingRecord: HospitalContextType['addImagingRecord'] = (data) => {
    const id = `IMG-${Math.floor(4005 + Math.random() * 5990)}`;
    const newImg: ImagingRecord = {
      ...data,
      id,
      uploadedDate: nowStamp(),
    };
    setImagingRecords((prev) => [newImg, ...prev]);
    logAudit('IMAGE_UPLOADED', `Uploaded ${id} (${data.scanType}) for UHID ${data.uhid}`);
    return newImg;
  };

  const updateImageStatus = (imageId: string, status: ImagingRecord['imageStatus']) => {
    setImagingRecords((prev) =>
      prev.map((img) => (img.id === imageId ? { ...img, imageStatus: status } : img))
    );
    logAudit('IMAGE_STATUS_UPDATED', `${imageId} marked as ${status}`);
  };

  const createLabRequest: HospitalContextType['createLabRequest'] = (data) => {
    const id = `LAB-${Math.floor(5010 + Math.random() * 4900)}`;
    const newLab: LaboratoryRequest = {
      ...data,
      id,
      requestDate: nowStamp().split(' ')[0],
      status: 'Requested',
      results: [],
    };
    setLabRequests((prev) => [newLab, ...prev]);
    addNotification(
      'New laboratory request',
      `New Lab Order: ${data.testName}`,
      `${data.referringDoctor} ordered ${data.testName} for ${data.patientName} (UHID: ${data.uhid}).`,
      'laboratory',
      { relatedId: id, uhid: data.uhid, urgent: data.priority !== 'Normal' }
    );
    logAudit('LAB_REQUEST_CREATED', `Created ${id} (${data.testName}) for UHID ${data.uhid}`);
    return newLab;
  };

  const updateLabStatus = (labId: string, status: LabStatus, sampleId?: string) => {
    setLabRequests((prev) =>
      prev.map((l) =>
        l.id === labId ? { ...l, status, sampleId: sampleId ?? l.sampleId } : l
      )
    );
    logAudit('LAB_STATUS_UPDATED', `${labId} updated to ${status}`);
  };

  const saveLabResults = (labId: string, results: LabResultParameter[], verify = false) => {
    const lab = labRequests.find((l) => l.id === labId);
    setLabRequests((prev) =>
      prev.map((l) =>
        l.id === labId
          ? {
              ...l,
              results,
              status: verify ? 'Verified' : 'Results Ready',
              verifiedBy: verify ? currentUser.name : l.verifiedBy,
              verifiedAt: verify ? nowStamp() : l.verifiedAt,
            }
          : l
      )
    );
    if (lab) {
      addNotification(
        'Test result ready',
        verify ? `Lab Results Verified: ${lab.testName}` : `Lab Results Ready: ${lab.testName}`,
        `Results for ${lab.patientName} (UHID: ${lab.uhid}) are ${verify ? 'verified' : 'ready for review'}.`,
        'laboratory',
        { relatedId: labId, uhid: lab.uhid }
      );
      logAudit(verify ? 'LAB_RESULTS_VERIFIED' : 'LAB_RESULTS_ENTERED', `${labId} updated`);
    }
  };

  const createOrUpdateReport: HospitalContextType['createOrUpdateReport'] = (data) => {
    if (data.id) {
      let updatedReport!: MedicalReport;
      setReports((prev) =>
        prev.map((r) => {
          if (r.id === data.id) {
            updatedReport = { ...r, ...data, reportDate: nowStamp().split(' ')[0] };
            return updatedReport;
          }
          return r;
        })
      );
      logAudit('REPORT_UPDATED', `Updated report ${data.id}`);
      return updatedReport;
    }
    const id = `RPT-${Math.floor(7005 + Math.random() * 2900)}`;
    const newReport: MedicalReport = {
      ...data,
      id,
      reportDate: nowStamp().split(' ')[0],
    };
    setReports((prev) => [newReport, ...prev]);
    logAudit('REPORT_CREATED', `Created report ${id} for UHID ${data.uhid}`);
    return newReport;
  };

  const updateReportStatus = (reportId: string, status: ReportStatus) => {
    const rpt = reports.find((r) => r.id === reportId);
    setReports((prev) =>
      prev.map((r) =>
        r.id === reportId
          ? {
              ...r,
              verificationStatus: status,
              verifiedBy:
                status === 'Verified' || status === 'Released'
                  ? currentUser.name
                  : r.verifiedBy,
              releasedAt: status === 'Released' ? nowStamp() : r.releasedAt,
            }
          : r
      )
    );
    if (rpt && (status === 'Verified' || status === 'Released')) {
      addNotification(
        'Report verified',
        `Report ${status}: ${rpt.examinationType}`,
        `${rpt.examinationType} report for ${rpt.patientName} (UHID: ${rpt.uhid}) ${status.toLowerCase()} by ${currentUser.name}.`,
        'reports',
        {
          patientNotificationText:
            status === 'Released'
              ? `Dear ${rpt.patientName}, your ${rpt.examinationType} report is now ready at BloomLife Hospital. Please consult ${rpt.doctorName}.`
              : undefined,
          relatedId: reportId,
          uhid: rpt.uhid,
        }
      );
      logAudit('REPORT_STATUS_CHANGED', `${reportId} marked as ${status} by ${currentUser.name}`);
    }
  };

  const updatePatientContact = (patientId: string, phone: string, address: string) => {
    setPatients((prev) =>
      prev.map((p) => (p.id === patientId ? { ...p, phone, address } : p))
    );
    logAudit('PATIENT_UPDATED', `Updated contact details for patient ${patientId}`);
  };

  const addPatient: HospitalContextType['addPatient'] = (data) => {
    const newPatient: Patient = {
      ...data,
      id: `pat-${Date.now()}`,
      createdAt: nowStamp().split(' ')[0],
    };
    setPatients((prev) => [newPatient, ...prev]);
    logAudit('PATIENT_CREATED', `Registered patient ${newPatient.name} (UHID: ${newPatient.uhid})`);
    return newPatient;
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const resetDemoData = () => {
    localStorage.clear();
    setPatients(INITIAL_PATIENTS);
    setRequests(INITIAL_REQUESTS);
    setAppointments(INITIAL_APPOINTMENTS);
    setImagingRecords(INITIAL_IMAGING_RECORDS);
    setLabRequests(INITIAL_LAB_REQUESTS);
    setReports(INITIAL_REPORTS);
    setNotifications(INITIAL_NOTIFICATIONS);
    setAuditLogs(INITIAL_AUDIT_LOGS);
  };

  return (
    <HospitalContext.Provider
      value={{
        currentUser,
        setCurrentUser,
        activeModule,
        setActiveModule,
        selectedPatientId,
        setSelectedPatientId,
        activePatientToken,
        setActivePatientToken,
        patients,
        requests,
        appointments,
        imagingRecords,
        labRequests,
        reports,
        notifications,
        auditLogs,
        createDoctorReferral,
        acceptExaminationRequest,
        scheduleAppointment,
        updateAppointmentStatus,
        rescheduleAppointment,
        sendRescheduleOptionsToPatient,
        confirmPatientRescheduleSlot,
        requestAlternativeTime,
        addImagingRecord,
        updateImageStatus,
        createLabRequest,
        updateLabStatus,
        saveLabResults,
        createOrUpdateReport,
        updateReportStatus,
        updatePatientContact,
        addPatient,
        markNotificationRead,
        markAllNotificationsRead,
        addNotification,
        resetDemoData,
      }}
    >
      {children}
    </HospitalContext.Provider>
  );
};

export const useHospital = () => {
  const ctx = useContext(HospitalContext);
  if (!ctx) throw new Error('useHospital must be used within HospitalProvider');
  return ctx;
};
