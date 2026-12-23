export type UserRole =
  | 'Administrator'
  | 'Radiology Staff'
  | 'Laboratory Staff'
  | 'Radiologist'
  | 'Pathologist'
  | 'Technician'
  | 'Receptionist'
  | 'Doctor';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department: string;
  avatarInitials: string;
}

export interface Patient {
  id: string;
  uhid: string;
  name: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  phone: string;
  address: string;
  referringDoctor: string;
  department: string;
  createdAt: string;
}

export interface Doctor {
  id: string;
  name: string;
  department: string;
  specialization: string;
}

export interface Technician {
  id: string;
  name: string;
  department: 'Radiology' | 'Laboratory';
  specialization: string;
  available: boolean;
}

export interface ScanningRoom {
  id: string;
  name: string;
  modality: ScanType;
  location: string;
  status: 'Available' | 'In Use' | 'Maintenance';
}

export type ScanType = 'X-ray' | 'CT Scan' | 'MRI' | 'Ultrasound';
export type PriorityLevel = 'Normal' | 'Urgent' | 'STAT';

export type AppointmentStatus =
  | 'Pending'
  | 'Scheduled'
  | 'Confirmed'
  | 'Checked In'
  | 'Waiting'
  | 'Arrived'
  | 'In Progress'
  | 'Completed'
  | 'Cancelled'
  | 'Reschedule Requested'
  | 'Finding Available Slot'
  | 'Awaiting Patient Confirmation'
  | 'Alternative Time Requested'
  | 'Rescheduled'
  | 'Rescheduled – Confirmed'
  | 'Confirmation Expired'
  | 'Reschedule Failed';

export interface ExaminationRequest {
  id: string;
  patientId: string;
  patientName: string;
  uhid: string;
  phone: string;
  referringDoctor: string;
  department: string;
  targetDepartment: 'Radiology' | 'Laboratory';
  examinationType: string; // e.g. 'MRI', 'X-ray', 'Complete Blood Count'
  bodyPart?: string;
  clinicalNotes: string;
  priority: PriorityLevel;
  status: 'New' | 'Accepted' | 'Scheduled' | 'In Progress' | 'Completed' | 'Cancelled';
  createdAt: string;
}

export interface RescheduleHistoryEntry {
  id: string;
  previousDate: string;
  previousTime: string;
  previousRoom: string;
  previousTechnician: string;
  newDate: string;
  newTime: string;
  newRoom: string;
  newTechnician: string;
  reason: string;
  changedBy: string;
  timestamp: string;
}

export interface RescheduleSlotOption {
  id: string;
  date: string;
  time: string;
  room: string;
  machine: string;
  technician: string;
}

export interface PendingRescheduleToken {
  token: string;
  expiresAt: string;
  reason: string;
  options: RescheduleSlotOption[];
  used: boolean;
  confirmationRef?: string;
  patientPreference?: {
    preferredDate: string;
    period: 'Morning' | 'Afternoon';
    notes: string;
  };
}

export interface ScanAppointment {
  id: string;
  requestId?: string;
  patientId: string;
  patientName: string;
  uhid: string;
  phone: string;
  referringDoctor: string;
  department: string;
  scanType: ScanType;
  bodyPart: string;
  clinicalNotes: string;
  priority: PriorityLevel;
  appointmentDate: string; // YYYY-MM-DD
  appointmentTime: string; // HH:mm
  assignedTechnician: string;
  scanRoom: string;
  preparationInstructions: string;
  status: AppointmentStatus;
  createdAt: string;
  rescheduleHistory?: RescheduleHistoryEntry[];
  pendingRescheduleToken?: PendingRescheduleToken;
}

export interface StudyImage {
  imageId: string;
  uhid: string;
  studyId: string;
  scanType: ScanType;
  bodyPart: string;
  imageUrl: string;
  viewName: string;
  slideNumber: number;
}

export interface ClinicalInfo {
  clinicalIndication: string;
  patientSymptoms: string;
  suspectedCondition: string;
  radiologistFindings?: string;
  impression?: string;
  reviewStatus: string;
  isDemo?: boolean;
}

export interface ImagingRecord {
  id: string;
  appointmentId?: string;
  requestId?: string;
  patientId: string;
  patientName: string;
  uhid: string;
  scanType: ScanType;
  bodyPart: string;
  scanDate: string;
  technician: string;
  uploadedDate: string;
  imageStatus:
    | 'Uploaded'
    | 'Processing'
    | 'DICOM Verified'
    | 'Verified'
    | 'Review Required'
    | 'Rejected'
    | 'Reviewed'
    | 'Archived';
  dicomStudyUid: string;
  modality: string;
  fileName: string;
  previewUrl: string;
  images?: StudyImage[];
  clinicalInfo?: ClinicalInfo;
  notes?: string;
}

export type LabCategory =
  | 'Blood Tests'
  | 'Urine Tests'
  | 'Biochemistry'
  | 'Hematology'
  | 'Microbiology'
  | 'Pathology';

export type LabStatus =
  | 'Requested'
  | 'Sample Collection Pending'
  | 'Sample Collected'
  | 'Processing'
  | 'Results Ready'
  | 'Verified'
  | 'Completed';

export interface LabResultParameter {
  parameter: string;
  value: string;
  unit: string;
  referenceRange: string;
  flag: 'Normal' | 'High' | 'Low' | 'Critical';
}

export interface LaboratoryRequest {
  id: string;
  requestId?: string;
  patientId: string;
  patientName: string;
  uhid: string;
  referringDoctor: string;
  category: LabCategory;
  testName: string;
  sampleType: string;
  sampleId?: string;
  requestDate: string;
  assignedTechnician: string;
  priority: PriorityLevel;
  status: LabStatus;
  clinicalNotes: string;
  results: LabResultParameter[];
  verifiedBy?: string;
  verifiedAt?: string;
}

export type ReportStatus = 'Draft' | 'Awaiting Verification' | 'Verified' | 'Released';

export interface ReportVersion {
  version: number;
  modifiedAt: string;
  modifiedBy: string;
  changes: string;
}

export interface MedicalReport {
  id: string;
  patientId: string;
  patientName: string;
  uhid: string;
  doctorName: string;
  department: 'Radiology' | 'Laboratory';
  examinationType: string;
  scanOrTestDate: string;
  findings: string;
  impression: string;
  reportingSpecialist: string;
  verificationStatus: ReportStatus;
  reportDate: string;
  verifiedBy?: string;
  releasedAt?: string;
  critical?: boolean;
  digitalSignature?: string;
  versions?: ReportVersion[];
}

export type NotificationCategory =
  | 'New doctor referral'
  | 'New radiology request'
  | 'New laboratory request'
  | 'Appointment scheduled'
  | 'Appointment rescheduled'
  | 'Patient arrived'
  | 'Scan completed'
  | 'Test result ready'
  | 'Report verified'
  | 'Urgent examination';

export interface HospitalNotification {
  id: string;
  category: NotificationCategory;
  title: string;
  message: string;
  patientNotificationText?: string;
  timestamp: string;
  read: boolean;
  targetModule: ModuleKey;
  relatedId?: string;
  uhid?: string;
  urgent?: boolean;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  user: string;
  role: UserRole;
  action: string;
  details: string;
}

export type ModuleKey =
  | 'dashboard'
  | 'scheduling'
  | 'imaging'
  | 'laboratory'
  | 'reports'
  | 'patients'
  | 'analytics';
