import { describe, expect, it } from 'vitest';
import { formatGrade, getAppreciation, parseGradeInput } from './utils';

describe('parseGradeInput (notes décimales 0 à 20 par pas de 0,25)', () => {
  it('accepte les entiers et nombres à virgule ou point valides', () => {
    expect(parseGradeInput('0')).toEqual({ valid: true, value: 0 });
    expect(parseGradeInput('20')).toEqual({ valid: true, value: 20 });
    expect(parseGradeInput('14,5')).toEqual({ valid: true, value: 14.5 });
    expect(parseGradeInput('15.75')).toEqual({ valid: true, value: 15.75 });
    expect(parseGradeInput('12,25')).toEqual({ valid: true, value: 12.25 });
    expect(parseGradeInput('')).toEqual({ valid: true, value: null });
  });

  it('rejette les notes hors bornes ou hors pas de 0,25', () => {
    expect(parseGradeInput('-1').valid).toBe(false);
    expect(parseGradeInput('20,25').valid).toBe(false);
    expect(parseGradeInput('14,3').valid).toBe(false);
    expect(parseGradeInput('abc').valid).toBe(false);
  });
});

describe('formatGrade & getAppreciation', () => {
  it('formate les décimales en notation française', () => {
    expect(formatGrade(14.5)).toBe('14,50');
    expect(formatGrade(16)).toBe('16');
    expect(formatGrade(null)).toBe('—');
  });

  it('retourne une appréciation cohérente', () => {
    expect(getAppreciation(16.5)).toBe('Très bien');
    expect(getAppreciation(10)).toBe('Passable');
    expect(getAppreciation(8.25)).toContain('Insuffisant');
  });
});
