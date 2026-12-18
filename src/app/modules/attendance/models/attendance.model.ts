export type AttendanceStatus =
  | 'Present'
  | 'Absent'
  | 'Late'
  | 'Half Day'
  | 'Leave'
  | 'WFH'
  | 'Holiday'
  | 'Week Off'
  | 'Unmarked';

export type WorkMode = 'Office' | 'WFH' | 'On-Duty';

export type PunchSource = 'SELF' | 'PROXY';

export type AttendanceTab =
  | 'my-attendance'
  | 'calendar'
  | 'proxy'
  | 'regularization'
  | 'reports';

export type RegularizationStatus = 'Pending' | 'Approved' | 'Rejected';

export type CalendarDotColor = 'green' | 'red' | 'amber' | 'blue' | 'grey' | 'none';

export interface StaffMember {
  id: string;
  name: string;
  initials: string;
  department: string;
  role: string;
  centre: string;
  shift: string;
  email: string;
}

export interface AttendanceRecord {
  id: string;
  userId: string;
  userName: string;
  userInitials: string;
  department: string;
  role: string;
  centre: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  checkIn: string | null; // HH:mm
  checkOut: string | null; // HH:mm
  workMode: WorkMode;
  source: PunchSource;
  remarks: string;
  shift: string;
  markedBy?: string;
  markedByRole?: string;
  updatedAt: string;
  totalMinutes: number;
}

export interface RegularizationRequest {
  id: string;
  userId: string;
  userName: string;
  userInitials: string;
  department: string;
  date: string; // YYYY-MM-DD
  currentStatus: AttendanceStatus;
  requestedCheckIn: string; // HH:mm
  requestedCheckOut: string; // HH:mm
  reason: string;
  status: RegularizationStatus;
  submittedAt: string;
  reviewedBy?: string;
  reviewComment?: string;
  reviewedAt?: string;
}

export interface MonthlyKpiSummary {
  presentDays: number;
  absentDays: number;
  lateOrHalfDays: number;
  leaveOrWfhDays: number;
  totalMinutes: number;
  totalHoursFormatted: string;
  attendanceRatePercent: number;
}

export interface CalendarDayCell {
  dateStr: string;
  dayNumber: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  isWeekend: boolean;
  record: AttendanceRecord | null;
  dotColor: CalendarDotColor;
}

export interface AttendanceReportFilter {
  fromDate: string;
  toDate: string;
  department: string;
  status: string;
  searchQuery: string;
}

export interface ToastMessage {
  id: number;
  type: 'success' | 'info' | 'warning' | 'error';
  text: string;
}
