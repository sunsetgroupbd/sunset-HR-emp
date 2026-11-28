export type Role = 'ADMIN' | 'HR' | 'MANAGER' | 'VIEWER';

export type EmploymentType =
  | 'PERMANENT'
  | 'PROBATION'
  | 'CONTRACT'
  | 'PART_TIME'
  | 'INTERN';

export type EmployeeStatus = 'ACTIVE' | 'RESIGNED';

export type SeparationType =
  | 'RESIGNATION'
  | 'TERMINATION'
  | 'CONTRACT_END'
  | 'RETIREMENT'
  | 'ABSCONDING'
  | 'DEATH'
  | 'OTHER';

export type ClearanceStatus = 'PENDING' | 'IN_PROGRESS' | 'DONE';

export type SalaryChangeType =
  | 'JOINING'
  | 'INCREMENT'
  | 'PROMOTION'
  | 'TRANSFER'
  | 'CORRECTION';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  departmentId?: string | null;
  isActive?: boolean;
}

export interface Department {
  id: string;
  name: string;
  isActive: boolean;
}

export interface Designation {
  id: string;
  name: string;
  departmentId?: string | null;
  department?: Department;
  isActive: boolean;
}

export interface ReasonCategory {
  id: string;
  name: string;
  isVoluntary: boolean;
  isActive: boolean;
}

export interface Employee {
  id: string;
  employeeCode: string;
  fullName: string;
  phone: string;
  email: string;
  nid?: string; // sensitive
  address?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  departmentId: string;
  designationId: string;
  department?: { id: string; name: string };
  designation?: { id: string; name: string };
  managerId?: string | null;
  manager?: { id: string; employeeCode: string; fullName: string };
  grade?: string;
  employmentType: EmploymentType;
  recruitmentDate: string; // YYYY-MM-DD
  joiningDate: string; // YYYY-MM-DD
  probationEndDate?: string;
  confirmationDate?: string;
  contractEndDate?: string;
  currentSalary?: string; // sensitive decimal string
  bankName?: string; // sensitive
  bankAccountNo?: string; // sensitive
  status: EmployeeStatus;
  rehireOfId?: string;
  separation?: {
    id: string;
    resignationDate?: string;
    lastWorkingDate?: string;
    serviceDays?: number;
    separationType?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface SalaryHistory {
  id: string;
  employeeId: string;
  effectiveDate: string; // YYYY-MM-DD
  salary?: string; // sensitive decimal string
  designationId?: string;
  departmentId?: string;
  department?: { id: string; name: string };
  designation?: { id: string; name: string };
  changeType: SalaryChangeType;
  remarks?: string;
  createdAt: string;
}

export interface Separation {
  id: string;
  employeeId: string;
  resignationDate: string; // YYYY-MM-DD
  lastWorkingDate: string; // YYYY-MM-DD
  separationType: SeparationType;
  reasonCategoryId: string;
  reasonCategory?: { id: string; name: string; isVoluntary: boolean };
  reasonDetail?: string;
  noticeDays: number;
  serviceDays: number;
  rehireEligible: boolean;
  clearanceStatus: ClearanceStatus;
  finalSettlementAmount?: string; // sensitive decimal string
  settlementDate?: string;
  exitInterviewDone: boolean;
  remarks?: string;
  employee?: Partial<Employee>;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
  };
}

export interface ApiErrorResponse {
  statusCode: number;
  message: string;
  errors?: Array<{ field?: string; message: string }>;
}

export interface DashboardSummary {
  totalEverHired: number;
  activeHeadcount: number;
  resignedInPeriod: number;
  hiredInPeriod: number;
  attritionRate: string; // e.g. "10.53%"
  monthlyPayroll?: string; // sensitive decimal string
}

export interface DashboardMonthly {
  month: string; // YYYY-MM
  hired: number;
  resigned: number;
}

export interface DashboardDepartment {
  departmentId: string;
  name: string;
  headcount: number;
  hired: number;
  resigned: number;
  attritionRate: string;
}

export interface DashboardReason {
  reasonCategoryId: string;
  name: string;
  isVoluntary: boolean;
  count: number;
}

export interface DashboardDesignation {
  designationId: string;
  name: string;
  resigned: number;
}

export interface DashboardTenure {
  bucket: '0-6m' | '6-12m' | '1-3y' | '3y+';
  count: number;
}

export interface DashboardUpcoming {
  probation: Employee[];
  contract: Employee[];
}

export interface AuditLogItem {
  id: string;
  userId?: string;
  action: string;
  entity: string;
  entityId?: string;
  beforeJson?: any;
  afterJson?: any;
  createdAt: string;
  user?: { id: string; name: string; email: string; role: Role };
}
