/**
 * Plain-English labels for the codes the API uses.
 *
 * The database keeps short codes (ACTIVE, PART_TIME, ...). These helpers turn
 * them into everyday words for display, so we never have to show raw codes in
 * the interface.
 */

const LABELS: Record<string, string> = {
  // Employee status
  ACTIVE: 'Active',
  RESIGNED: 'Left',

  // Job type
  PERMANENT: 'Permanent',
  PROBATION: 'Probation',
  CONTRACT: 'Contract',
  PART_TIME: 'Part-time',
  INTERN: 'Intern',

  // Exit type
  RESIGNATION: 'Resigned',
  TERMINATION: 'Terminated',
  CONTRACT_END: 'Contract ended',
  RETIREMENT: 'Retired',
  ABSCONDING: 'Left without notice',
  DEATH: 'Passed away',
  OTHER: 'Other',

  // Handover / clearance
  PENDING: 'Pending',
  IN_PROGRESS: 'In progress',
  DONE: 'Done',

  // User roles
  ADMIN: 'Admin',
  HR: 'HR',
  MANAGER: 'Manager',
  VIEWER: 'Viewer',

  // Salary change types
  JOINING: 'Joining',
  INCREMENT: 'Salary increase',
  PROMOTION: 'Promotion',
  TRANSFER: 'Transfer',
  CORRECTION: 'Correction',

  // Activity log actions
  CREATE: 'Created',
  UPDATE: 'Updated',
  DELETE: 'Deleted',
  LOGIN: 'Signed in',
  LOGOUT: 'Signed out',
  CANCEL: 'Cancelled',

  // Import batches
  PREVIEW: 'Preview',
  COMMITTED: 'Saved',
  FAILED: 'Failed',
  EMPLOYEES: 'Employees',
  SEPARATIONS: 'Exits',

  // Record names used in the activity log
  Department: 'Department',
  Designation: 'Job Title',
  ReasonCategory: 'Exit Reason',
  Employee: 'Employee',
  Separation: 'Exit Record',
  SalaryHistory: 'Salary Change',
  User: 'User',
  AuditLog: 'Activity Log',
  ImportBatch: 'Import',
};

export function friendlyLabel(value?: string | null): string {
  if (value === undefined || value === null || value === '') return '—';

  const text = String(value);
  const exact = LABELS[text];
  if (exact) return exact;

  const upper = LABELS[text.toUpperCase()];
  if (upper) return upper;

  // Unknown value: make it readable ("SOME_CODE" -> "Some code").
  return text
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/^\w/, (char) => char.toUpperCase());
}
