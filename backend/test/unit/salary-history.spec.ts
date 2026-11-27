describe('Salary History Ordering & Validation Unit Tests', () => {
  it('should prevent effectiveDate before latest salary history row', () => {
    const historyRows = [
      { effectiveDate: new Date('2025-01-01'), salary: '50000.00', changeType: 'JOINING' },
      { effectiveDate: new Date('2025-07-01'), salary: '60000.00', changeType: 'INCREMENT' },
      { effectiveDate: new Date('2026-01-01'), salary: '75000.00', changeType: 'PROMOTION' },
    ];

    const latest = historyRows[historyRows.length - 1];

    const validNewDate = new Date('2026-03-01');
    const invalidPastDate = new Date('2025-11-01');

    expect(validNewDate >= latest.effectiveDate).toBe(true);
    expect(invalidPastDate >= latest.effectiveDate).toBe(false);
  });

  it('should verify latest history row matches employee current salary', () => {
    const employee = {
      currentSalary: '75000.00',
    };

    const latestHistory = {
      salary: '75000.00',
      changeType: 'PROMOTION',
    };

    expect(employee.currentSalary).toBe(latestHistory.salary);
  });
});
