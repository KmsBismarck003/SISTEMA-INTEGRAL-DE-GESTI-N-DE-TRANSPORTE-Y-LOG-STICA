export interface Operator {
  id: string;
  name: string;
  documentId: string;
  licenseNumber: string;
  licenseType?: string;
  licenseIssue?: string;
  licenseExpiry: string;
  phone: string;
  email: string;
  status: string;
  branch?: string;
  active?: boolean;
  userId?: string | null;
}

export interface OperatorPayload {
  name: string;
  documentId: string;
  licenseNumber: string;
  licenseType: string;
  licenseIssue: string;
  licenseExpiry: string;
  phone: string;
  email: string;
  branch: string;
  status: string;
  active: boolean;
}