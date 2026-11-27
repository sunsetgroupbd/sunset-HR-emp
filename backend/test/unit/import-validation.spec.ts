describe('Import Validation Unit Tests', () => {
  const departments = new Set(['engineering', 'human resources', 'finance & accounts']);
  const designations = new Set(['software engineer', 'hr executive', 'accountant']);

  function validateImportRow(row: {
    fullName?: string;
    email?: string;
    department?: string;
    designation?: string;
    joiningDate?: string;
    salary?: string;
  }) {
    const errors: string[] = [];

    if (!row.fullName) errors.push('Full Name is required');
    if (!row.email) errors.push('Email is required');
    if (!row.department) {
      errors.push('Department is required');
    } else if (!departments.has(row.department.toLowerCase())) {
      errors.push(`Unknown department '${row.department}'`);
    }

    if (!row.designation) {
      errors.push('Designation is required');
    } else if (!designations.has(row.designation.toLowerCase())) {
      errors.push(`Unknown designation '${row.designation}'`);
    }

    if (!row.salary || isNaN(parseFloat(row.salary)) || parseFloat(row.salary) <= 0) {
      errors.push('Salary must be a positive number');
    }

    return errors;
  }

  it('should pass validation for a valid employee row', () => {
    const validRow = {
      fullName: 'Alice Smith',
      email: 'alice@example.com',
      department: 'Engineering',
      designation: 'Software Engineer',
      joiningDate: '2026-01-15',
      salary: '70000.00',
    };

    const errors = validateImportRow(validRow);
    expect(errors).toHaveLength(0);
  });

  it('should detect unknown department and designation', () => {
    const invalidRow = {
      fullName: 'Bob Unknown',
      email: 'bob@example.com',
      department: 'Astrophysics',
      designation: 'Astronaut',
      salary: '90000.00',
    };

    const errors = validateImportRow(invalidRow);
    expect(errors).toContain("Unknown department 'Astrophysics'");
    expect(errors).toContain("Unknown designation 'Astronaut'");
  });

  it('should detect non-positive salary', () => {
    const invalidRow = {
      fullName: 'Charlie Negative',
      email: 'charlie@example.com',
      department: 'Engineering',
      designation: 'Software Engineer',
      salary: '-500',
    };

    const errors = validateImportRow(invalidRow);
    expect(errors).toContain('Salary must be a positive number');
  });
});
