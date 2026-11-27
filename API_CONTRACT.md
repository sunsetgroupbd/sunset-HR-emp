# SHARED API CONTRACT (source of truth for both repos)

Base URL: https://api.<domain> (local: http://localhost:4000)
Format: JSON, camelCase. Dates are "YYYY-MM-DD" strings (date-only). Money is a decimal STRING (e.g. "45000.00"). IDs are UUID strings.
Pagination query: ?page=1&pageSize=20&sort=field:asc|desc&q=search
List response: { "data": [...], "meta": { "page", "pageSize", "total" } }
Error response: { "statusCode", "message", "errors": [{ "field", "message" }] }

## Health
GET /health -> { status: "ok" }

## Auth (httpOnly cookies, no tokens in JSON)
POST /auth/login            { email, password } -> sets cookies hr_access (15 min)
                            and hr_refresh (7 days); returns { user }
POST /auth/refresh          rotates cookies
POST /auth/logout           clears cookies
GET  /auth/me               -> { id, name, email, role, departmentId }
POST /auth/change-password  { currentPassword, newPassword }
Roles: ADMIN | HR | MANAGER | VIEWER
Sensitive fields (salary, nid, bank*, settlement amount) are OMITTED (not null)
from responses for MANAGER and VIEWER.

## Lookups (ADMIN write, all roles read)
GET/POST/PATCH /departments           { name, isActive }
GET/POST/PATCH /designations          { name, departmentId?, isActive }
GET/POST/PATCH /reason-categories     { name, isVoluntary, isActive }

## Employees
GET   /employees?q&departmentId&designationId&status&employmentType&joiningYear&page&pageSize&sort
POST  /employees                      (ADMIN, HR)
GET   /employees/:id
PATCH /employees/:id                  (ADMIN, HR)
GET   /employees/:id/salary-history
POST  /employees/:id/salary-changes   { effectiveDate, salary, designationId?,
                                        departmentId?, changeType, remarks? }
GET   /employees/:id/audit
Employee fields: id, employeeCode, fullName, phone, email, nid*, address,
emergencyContactName, emergencyContactPhone, departmentId, designationId,
department{id,name}, designation{id,name}, managerId, grade, employmentType
(PERMANENT|PROBATION|CONTRACT|PART_TIME|INTERN), recruitmentDate, joiningDate,
probationEndDate, confirmationDate, contractEndDate, currentSalary*, bankName*,
bankAccountNo*, status (ACTIVE|RESIGNED), createdAt, updatedAt
(* = sensitive). employeeCode and status are server-controlled, never sent on create/update.

## Separations
GET    /separations?q&departmentId&reasonCategoryId&separationType&year&month&page&pageSize
POST   /separations     { employeeId, resignationDate, lastWorkingDate, separationType,
                           reasonCategoryId, reasonDetail, rehireEligible,
                           clearanceStatus, finalSettlementAmount*, settlementDate,
                           exitInterviewDone, remarks }
GET    /separations/:id
PATCH  /separations/:id
DELETE /separations/:id?reason=...   (cancel; employee back to ACTIVE; audited)
Response adds computed: noticeDays, serviceDays, employee{...}
separationType: RESIGNATION|TERMINATION|CONTRACT_END|RETIREMENT|ABSCONDING|DEATH|OTHER
clearanceStatus: PENDING|IN_PROGRESS|DONE

## Dashboard (all accept ?year&month&departmentId)
GET /dashboard/summary       { totalEverHired, activeHeadcount, resignedInPeriod,
                               hiredInPeriod, attritionRate, monthlyPayroll* }
GET /dashboard/monthly       [{ month: "2026-01", hired, resigned }]
GET /dashboard/by-department [{ departmentId, name, headcount, hired, resigned, attritionRate }]
GET /dashboard/by-reason     [{ reasonCategoryId, name, isVoluntary, count }]
GET /dashboard/by-designation[{ designationId, name, resigned }]
GET /dashboard/by-tenure     [{ bucket: "0-6m|6-12m|1-3y|3y+", count }]
GET /dashboard/upcoming?days=30  { probation:[...], contract:[...] }

## Exports (return xlsx file download)
GET /exports/employees   GET /exports/separations   (same filters as lists)
GET /exports/headcount-by-month?year=

## Import (ADMIN, HR)
GET  /imports/templates/:type              type = employees | separations (xlsx)
POST /imports/:type/preview                multipart file -> { batchId, mapping,
                                           totalRows, validRows, errors:[{row,column,message}] }
POST /imports/:batchId/commit              { mode: "ALL_OR_NOTHING" | "VALID_ONLY",
                                             mappingOverrides? }
GET  /imports/:batchId/errors              (xlsx error report)

## Users & audit (ADMIN)
GET/POST/PATCH /users  { name, email, role, departmentId?, isActive, password? }
POST /users/:id/reset-password
GET  /audit-logs?userId&entity&action&from&to&page&pageSize
