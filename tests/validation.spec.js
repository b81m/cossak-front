import { describe, it, expect } from 'vitest';
import {
  getPasswordRules,
  validateEmail,
  validateInstitution,
  validatePassword,
  validateUsername,
} from '@/api/validation';

describe('validation.js', () => {
  it('validates username length between 3 and 50', () => {
    expect(validateUsername('ab')).toContain('от 3 до 50');
    expect(validateUsername('a'.repeat(51))).toContain('от 3 до 50');
    expect(validateUsername('ivan')).toBe('');
  });

  it('validates email format and max length 255', () => {
    expect(validateEmail('')).not.toBe('');
    expect(validateEmail('bad-email')).not.toBe('');
    expect(validateEmail('a'.repeat(250) + '@b.com')).not.toBe('');
    expect(validateEmail('ivan@example.com')).toBe('');
  });

  it('validates institution as optional or required', () => {
    expect(validateInstitution('', { required: false })).toBe('');
    expect(validateInstitution('', { required: true })).not.toBe('');
    expect(validateInstitution('A', { required: false })).toContain('от 2 до 150');
    expect(validateInstitution('Казачий музей', { required: true })).toBe('');
  });

  it('checks password complexity rules', () => {
    expect(validatePassword('weak')).not.toBe('');
    expect(validatePassword('password1!')).not.toBe('');
    expect(validatePassword('PASSWORD1!')).not.toBe('');
    expect(validatePassword('Password1')).not.toBe('');
    expect(validatePassword('Password-1')).toBe('');

    const rules = getPasswordRules('Password-1');
    expect(rules.every((r) => r.valid)).toBe(true);
  });
});
