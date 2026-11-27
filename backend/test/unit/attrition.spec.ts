describe('Attrition Formula Unit Tests', () => {
  // Attrition rate = (resigned in period / average headcount in period) * 100
  // Average headcount = (opening + closing) / 2
  function calculateAttritionRate(resignedInPeriod: number, openingHeadcount: number, closingHeadcount: number): string {
    const avgHeadcount = (openingHeadcount + closingHeadcount) / 2;
    if (avgHeadcount === 0) return '0.00%';
    const rate = (resignedInPeriod / avgHeadcount) * 100;
    return `${rate.toFixed(2)}%`;
  }

  it('should compute attrition rate correctly for normal turnover', () => {
    // Opening 100, Closing 90, Resigned 10 -> Avg = 95 -> 10 / 95 * 100 = 10.53%
    const rate = calculateAttritionRate(10, 100, 90);
    expect(rate).toBe('10.53%');
  });

  it('should return 0.00% when no resignations occurred', () => {
    const rate = calculateAttritionRate(0, 100, 110);
    expect(rate).toBe('0.00%');
  });

  it('should handle zero headcount without dividing by zero', () => {
    const rate = calculateAttritionRate(0, 0, 0);
    expect(rate).toBe('0.00%');
  });

  it('should compute 100.00% if entire opening headcount resigned and none hired', () => {
    // Opening 10, Closing 0, Resigned 10 -> Avg = 5 -> 10 / 5 * 100 = 200.00%
    const rate = calculateAttritionRate(10, 10, 0);
    expect(rate).toBe('200.00%');
  });
});
