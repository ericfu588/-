
export interface Contact {
  id: string;
  name: string;
  title: string;
  phone: string;
  notes: string;
}

export interface Organization {
  id: string; // The code, e.g., "A002"
  name: string;
  contacts: Contact[];
}

export interface Permissions {
  canViewGeneralQuery: boolean;
  canManageAccounts: boolean;
  canManageCustomers: boolean;
}

export interface User {
  id: string;
  username: string;
  name: string;
  password?: string; // Should not be stored in frontend state long-term
  employeeId?: string;
  department?: string;
  phone?: string;
  extension?: string;
  permissions: Permissions;
}

export interface ReportEvent {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  weekId: string; // YYYY-Www
  org: string;
  contact: string;
  time?: string; // HH:mm
  visitTypes: string[];
  visitOtherText?: string;
  relation?: '良' | '尚可' | '劣' | '';
  willingness?: '是' | '否' | '';
  price?: number | string;
  system?: string;
  reason?: string;
  solution?: string;
  color: string;
  createdAt?: Date;
  updatedAt?: Date;
}