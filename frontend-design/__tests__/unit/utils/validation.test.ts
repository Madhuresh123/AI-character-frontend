import { describe, it, expect } from 'vitest';
import {
  validateRegistrationForm,
  validateLoginForm,
  validateMessageContent,
} from '@/utils/validation';

describe('validateRegistrationForm', () => {
  it('accepts valid registration input', () => {
    const result = validateRegistrationForm('John', 'john@example.com', 'password123');
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual({});
  });

  it('rejects empty name', () => {
    const result = validateRegistrationForm('', 'john@example.com', 'password123');
    expect(result.valid).toBe(false);
    expect(result.errors.name).toBeDefined();
  });

  it('rejects name over 100 characters', () => {
    const longName = 'a'.repeat(101);
    const result = validateRegistrationForm(longName, 'john@example.com', 'password123');
    expect(result.valid).toBe(false);
    expect(result.errors.name).toBeDefined();
  });

  it('accepts name of exactly 100 characters', () => {
    const name = 'a'.repeat(100);
    const result = validateRegistrationForm(name, 'john@example.com', 'password123');
    expect(result.valid).toBe(true);
  });

  it('accepts name of exactly 1 character', () => {
    const result = validateRegistrationForm('J', 'john@example.com', 'password123');
    expect(result.valid).toBe(true);
  });

  it('rejects empty email', () => {
    const result = validateRegistrationForm('John', '', 'password123');
    expect(result.valid).toBe(false);
    expect(result.errors.email).toBeDefined();
  });

  it('rejects email over 254 characters', () => {
    const longEmail = 'a'.repeat(246) + '@test.com'; // 255 chars
    const result = validateRegistrationForm('John', longEmail, 'password123');
    expect(result.valid).toBe(false);
    expect(result.errors.email).toBeDefined();
  });

  it('accepts email of exactly 254 characters', () => {
    const longEmail = 'a'.repeat(245) + '@test.com'; // 254 chars
    const result = validateRegistrationForm('John', longEmail, 'password123');
    expect(result.valid).toBe(true);
  });

  it('rejects invalid email format (no @)', () => {
    const result = validateRegistrationForm('John', 'invalid-email', 'password123');
    expect(result.valid).toBe(false);
    expect(result.errors.email).toBeDefined();
  });

  it('rejects invalid email format (no domain)', () => {
    const result = validateRegistrationForm('John', 'user@', 'password123');
    expect(result.valid).toBe(false);
    expect(result.errors.email).toBeDefined();
  });

  it('rejects password shorter than 8 characters', () => {
    const result = validateRegistrationForm('John', 'john@example.com', 'short');
    expect(result.valid).toBe(false);
    expect(result.errors.password).toBeDefined();
  });

  it('rejects password over 128 characters', () => {
    const longPassword = 'a'.repeat(129);
    const result = validateRegistrationForm('John', 'john@example.com', longPassword);
    expect(result.valid).toBe(false);
    expect(result.errors.password).toBeDefined();
  });

  it('accepts password of exactly 8 characters', () => {
    const result = validateRegistrationForm('John', 'john@example.com', 'abcdefgh');
    expect(result.valid).toBe(true);
  });

  it('accepts password of exactly 128 characters', () => {
    const password = 'a'.repeat(128);
    const result = validateRegistrationForm('John', 'john@example.com', password);
    expect(result.valid).toBe(true);
  });

  it('returns multiple errors when multiple fields are invalid', () => {
    const result = validateRegistrationForm('', 'bad', 'short');
    expect(result.valid).toBe(false);
    expect(Object.keys(result.errors).length).toBeGreaterThanOrEqual(2);
  });
});

describe('validateLoginForm', () => {
  it('accepts valid login input', () => {
    const result = validateLoginForm('user@example.com', 'mypassword');
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual({});
  });

  it('rejects empty email', () => {
    const result = validateLoginForm('', 'password123');
    expect(result.valid).toBe(false);
    expect(result.errors.email).toBeDefined();
  });

  it('rejects invalid email format', () => {
    const result = validateLoginForm('not-an-email', 'password123');
    expect(result.valid).toBe(false);
    expect(result.errors.email).toBeDefined();
  });

  it('rejects email over 254 characters', () => {
    const longEmail = 'a'.repeat(246) + '@test.com'; // 255 chars
    const result = validateLoginForm(longEmail, 'password123');
    expect(result.valid).toBe(false);
    expect(result.errors.email).toBeDefined();
  });

  it('accepts email of exactly 254 characters', () => {
    const longEmail = 'a'.repeat(245) + '@test.com'; // 254 chars
    const result = validateLoginForm(longEmail, 'password123');
    expect(result.valid).toBe(true);
  });

  it('rejects empty password', () => {
    const result = validateLoginForm('user@example.com', '');
    expect(result.valid).toBe(false);
    expect(result.errors.password).toBeDefined();
  });

  it('accepts password of exactly 1 character', () => {
    const result = validateLoginForm('user@example.com', 'a');
    expect(result.valid).toBe(true);
  });

  it('rejects password over 128 characters', () => {
    const longPassword = 'a'.repeat(129);
    const result = validateLoginForm('user@example.com', longPassword);
    expect(result.valid).toBe(false);
    expect(result.errors.password).toBeDefined();
  });

  it('accepts password of exactly 128 characters', () => {
    const password = 'a'.repeat(128);
    const result = validateLoginForm('user@example.com', password);
    expect(result.valid).toBe(true);
  });
});

describe('validateMessageContent', () => {
  it('accepts valid message content', () => {
    const result = validateMessageContent('Hello, how are you?');
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual({});
  });

  it('rejects empty string', () => {
    const result = validateMessageContent('');
    expect(result.valid).toBe(false);
    expect(result.errors.content).toBeDefined();
  });

  it('rejects whitespace-only string', () => {
    const result = validateMessageContent('   \n\t  ');
    expect(result.valid).toBe(false);
    expect(result.errors.content).toBeDefined();
  });

  it('accepts message with leading/trailing whitespace if trimmed content is valid', () => {
    const result = validateMessageContent('  Hello  ');
    expect(result.valid).toBe(true);
  });

  it('rejects message exceeding 2000 characters after trimming', () => {
    const longMessage = 'a'.repeat(2001);
    const result = validateMessageContent(longMessage);
    expect(result.valid).toBe(false);
    expect(result.errors.content).toBeDefined();
  });

  it('accepts message of exactly 2000 characters', () => {
    const message = 'a'.repeat(2000);
    const result = validateMessageContent(message);
    expect(result.valid).toBe(true);
  });

  it('accepts message of exactly 1 character', () => {
    const result = validateMessageContent('a');
    expect(result.valid).toBe(true);
  });

  it('trims content before length check - whitespace padding beyond 2000', () => {
    const content = '   ' + 'a'.repeat(2000) + '   ';
    const result = validateMessageContent(content);
    expect(result.valid).toBe(true);
  });
});
