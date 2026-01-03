
export type BatteryStatus = 'Available' | 'Charging' | 'Needs Maintenance' | 'Faulty';

export const STATIONS = [
  'Daria',
  'Hallo Majra',
  'Malloya',
  'Mauli Jagran',
  'Pipliwala Manimajra',
  'Raipur khurd',
  'Sector 20',
  'Sector 26',
  'Sector 35',
  'Sector 42'
] as const;

export type Role = 'admin' | 'operator';

export interface User {
  id: string;
  username: string;
  password?: string;
  role: Role;
  fullName: string;
  assignedStation?: string;
  email: string; // Mandatory
  phone: string; // Mandatory
  joinedDate: string;
  status: 'Active' | 'Suspended' | 'Pending';
}

export type StationName = typeof STATIONS[number];

export interface BatteryRecord {
  id: string;
  serialNumber: string;
  stationId: string;
  operatorName: string;
  timestamp: string;
  status: BatteryStatus;
  notes: string;
}

export interface DailyOperationalRecord {
  id: string;
  stationId: string;
  date: string;
  firstSwaps: number;
  subsequentSwaps: number;
  cashCollected: number;
  operatorName: string;
}

export interface AttendanceRecord {
  id: string;
  userId: string;
  userName: string;
  stationId: string;
  date: string; // ISO String (start of day)
  timestamp: string; // Exact check-in time
}

export type ViewState = 'dashboard' | 'history' | 'operations' | 'performance' | 'admin-center' | 'attendance';
