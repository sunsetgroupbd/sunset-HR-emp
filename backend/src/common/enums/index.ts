export enum UserRole {
  ADMIN = 'ADMIN',
  HR = 'HR',
  MANAGER = 'MANAGER',
  VIEWER = 'VIEWER',
}

export enum EmploymentType {
  PERMANENT = 'PERMANENT',
  PROBATION = 'PROBATION',
  CONTRACT = 'CONTRACT',
  PART_TIME = 'PART_TIME',
  INTERN = 'INTERN',
}

export enum EmployeeStatus {
  ACTIVE = 'ACTIVE',
  RESIGNED = 'RESIGNED',
}

export enum SalaryChangeType {
  JOINING = 'JOINING',
  INCREMENT = 'INCREMENT',
  PROMOTION = 'PROMOTION',
  TRANSFER = 'TRANSFER',
  CORRECTION = 'CORRECTION',
}

export enum SeparationType {
  RESIGNATION = 'RESIGNATION',
  TERMINATION = 'TERMINATION',
  CONTRACT_END = 'CONTRACT_END',
  RETIREMENT = 'RETIREMENT',
  ABSCONDING = 'ABSCONDING',
  DEATH = 'DEATH',
  OTHER = 'OTHER',
}

export enum ClearanceStatus {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  DONE = 'DONE',
}

export enum ImportType {
  EMPLOYEES = 'EMPLOYEES',
  SEPARATIONS = 'SEPARATIONS',
}

export enum ImportStatus {
  PREVIEW = 'PREVIEW',
  COMMITTED = 'COMMITTED',
  FAILED = 'FAILED',
}
