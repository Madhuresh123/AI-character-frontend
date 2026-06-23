/**
 * Property 5: Registration form validation rules
 * Property 6: Login form validation rules
 *
 * Property 5: For any combination of name, email, and password input strings,
 * the registration form validation SHALL accept the input if and only if:
 * name is between 1 and 100 characters, email matches a standard email format
 * and is at most 254 characters, and password is between 8 and 128 characters.
 *
 * Property 6: For any combination of email and password input strings,
 * the login form validation SHALL accept the input if and only if:
 * email matches a standard email format and is at most 254 characters,
 * and password is between 1 and 128 characters.
 *
 * Feature: frontend-backend-integration, Property 5: Registration form validation rules
 * Feature: frontend-backend-integration, Property 6: Login form validation rules
 * Validates: Requirements 4.1, 5.1
 */
import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import {
  validateRegistrationForm,
  validateLoginForm,
} from '@/utils/validation';

// --- Email format reference ---
// The validation uses: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
// Valid email: no whitespace, has @, has domain with dot, each part non-empty
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// --- Generators ---

/**
 * Build a string from an array of ASCII char codes (printable, no whitespace, no @)
 */
function buildEmailLocalPart(codes: number[]): string {
  return codes.map((c) => String.fromCharCode(c)).join('');
}

/**
 * Arbitrary for a string of printable ASCII chars excluding whitespace and @
 * (codes 33-126, excluding 64 which is '@')
 */
function emailLocalPartArb(minLen: number, maxLen: number) {
  return fc
    .array(
      fc.integer({ min: 33, max: 126 }).filter((c) => c !== 64),
      { minLength: minLen, maxLength: maxLen },
    )
    .map(buildEmailLocalPart);
}

/**
 * Arbitrary for domain label chars (printable ASCII, no whitespace, no @, no .)
 * (codes 33-126, excluding 64 '@' and 46 '.')
 */
function domainLabelArb(minLen: number, maxLen: number) {
  return fc
    .array(
      fc.integer({ min: 33, max: 126 }).filter((c) => c !== 64 && c !== 46),
      { minLength: minLen, maxLength: maxLen },
    )
    .map(buildEmailLocalPart);
}

/**
 * Generates a valid email: local@domain.tld
 * Ensures total length ≤ 254 and matches EMAIL_REGEX
 */
const validEmailArb = fc
  .tuple(
    emailLocalPartArb(1, 60),
    domainLabelArb(1, 60),
    domainLabelArb(1, 60),
  )
  .map(([local, domain, tld]) => `${local}@${domain}.${tld}`)
  .filter((email) => email.length <= 254 && EMAIL_REGEX.test(email));

/**
 * Generates a valid name (1-100 characters, any string)
 */
const validNameArb = fc.string({ minLength: 1, maxLength: 100 });

/**
 * Generates a valid registration password (8-128 characters)
 */
const validRegPasswordArb = fc.string({ minLength: 8, maxLength: 128 });

/**
 * Generates a valid login password (1-128 characters)
 */
const validLoginPasswordArb = fc.string({ minLength: 1, maxLength: 128 });

/**
 * Generates an invalid name (empty or > 100 characters)
 */
const invalidNameArb = fc.oneof(
  fc.constant(''),
  fc.string({ minLength: 101, maxLength: 200 }),
);

/**
 * Generates an invalid email: either too long (>254), empty, or bad format.
 * Each variant is guaranteed to fail at least one validation rule.
 * A final .filter ensures only truly invalid emails pass through.
 */
const invalidEmailArb = fc.oneof(
  // Empty email
  fc.constant(''),
  // Too long: local part 250+ chars + @d.co (5 chars) = 255+ total > 254
  emailLocalPartArb(250, 280).map((s) => `${s}@d.co`),
  // Missing @ sign entirely (just printable chars without @ or .)
  domainLabelArb(3, 50),
  // Has @ but no dot in domain part at all
  fc.tuple(
    emailLocalPartArb(1, 20),
    domainLabelArb(1, 20),
  ).map(([local, domain]) => `${local}@${domain}`),
  // Contains whitespace (space in the middle makes it invalid for the regex)
  fc.tuple(
    domainLabelArb(1, 10),
    domainLabelArb(1, 10),
  ).map(([a, b]) => `${a} ${b}@d.co`),
).filter((email) => !isValidEmail(email));

/**
 * Generates an invalid registration password (< 8 or > 128 chars)
 */
const invalidRegPasswordArb = fc.oneof(
  fc.string({ minLength: 0, maxLength: 7 }),
  fc.string({ minLength: 129, maxLength: 200 }),
);

/**
 * Generates an invalid login password (empty or > 128 chars)
 */
const invalidLoginPasswordArb = fc.oneof(
  fc.constant(''),
  fc.string({ minLength: 129, maxLength: 200 }),
);

// --- Helper: Check if email is valid by our rules ---
function isValidEmail(email: string): boolean {
  return email.length >= 1 && email.length <= 254 && EMAIL_REGEX.test(email);
}

function isValidName(name: string): boolean {
  return name.length >= 1 && name.length <= 100;
}

function isValidRegPassword(password: string): boolean {
  return password.length >= 8 && password.length <= 128;
}

function isValidLoginPassword(password: string): boolean {
  return password.length >= 1 && password.length <= 128;
}

describe('Feature: frontend-backend-integration, Property 5: Registration form validation rules', () => {
  /**
   * Validates: Requirements 4.1
   */
  it('accepts input if and only if name is 1-100 chars, email is valid format ≤254 chars, and password is 8-128 chars', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 0, maxLength: 200 }),
        fc.string({ minLength: 0, maxLength: 300 }),
        fc.string({ minLength: 0, maxLength: 200 }),
        (name, email, password) => {
          const result = validateRegistrationForm(name, email, password);

          const nameValid = isValidName(name);
          const emailValid = isValidEmail(email);
          const passwordValid = isValidRegPassword(password);

          const shouldBeValid = nameValid && emailValid && passwordValid;

          expect(result.valid).toBe(shouldBeValid);
        },
      ),
      { numRuns: 500 },
    );
  });

  it('always accepts when all fields meet their constraints', () => {
    fc.assert(
      fc.property(
        validNameArb,
        validEmailArb,
        validRegPasswordArb,
        (name, email, password) => {
          const result = validateRegistrationForm(name, email, password);
          expect(result.valid).toBe(true);
          expect(Object.keys(result.errors)).toHaveLength(0);
        },
      ),
      { numRuns: 200 },
    );
  });

  it('rejects when name is invalid (empty or > 100 chars)', () => {
    fc.assert(
      fc.property(
        invalidNameArb,
        validEmailArb,
        validRegPasswordArb,
        (name, email, password) => {
          const result = validateRegistrationForm(name, email, password);
          expect(result.valid).toBe(false);
          expect(result.errors.name).toBeDefined();
        },
      ),
      { numRuns: 100 },
    );
  });

  it('rejects when email is invalid', () => {
    fc.assert(
      fc.property(
        validNameArb,
        invalidEmailArb,
        validRegPasswordArb,
        (name, email, password) => {
          const result = validateRegistrationForm(name, email, password);
          expect(result.valid).toBe(false);
          expect(result.errors.email).toBeDefined();
        },
      ),
      { numRuns: 100 },
    );
  });

  it('rejects when password is invalid (< 8 or > 128 chars)', () => {
    fc.assert(
      fc.property(
        validNameArb,
        validEmailArb,
        invalidRegPasswordArb,
        (name, email, password) => {
          const result = validateRegistrationForm(name, email, password);
          expect(result.valid).toBe(false);
          expect(result.errors.password).toBeDefined();
        },
      ),
      { numRuns: 100 },
    );
  });

  it('returns errors object with keys only for invalid fields', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 0, maxLength: 200 }),
        fc.string({ minLength: 0, maxLength: 300 }),
        fc.string({ minLength: 0, maxLength: 200 }),
        (name, email, password) => {
          const result = validateRegistrationForm(name, email, password);

          // Each error key should correspond to an actually invalid field
          if (result.errors.name) {
            expect(isValidName(name)).toBe(false);
          }
          if (result.errors.email) {
            expect(isValidEmail(email)).toBe(false);
          }
          if (result.errors.password) {
            expect(isValidRegPassword(password)).toBe(false);
          }

          // If field is invalid, there should be an error for it
          if (!isValidName(name)) {
            expect(result.errors.name).toBeDefined();
          }
          if (!isValidEmail(email)) {
            expect(result.errors.email).toBeDefined();
          }
          if (!isValidRegPassword(password)) {
            expect(result.errors.password).toBeDefined();
          }
        },
      ),
      { numRuns: 200 },
    );
  });
});

describe('Feature: frontend-backend-integration, Property 6: Login form validation rules', () => {
  /**
   * Validates: Requirements 5.1
   */
  it('accepts input if and only if email is valid format ≤254 chars and password is 1-128 chars', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 0, maxLength: 300 }),
        fc.string({ minLength: 0, maxLength: 200 }),
        (email, password) => {
          const result = validateLoginForm(email, password);

          const emailValid = isValidEmail(email);
          const passwordValid = isValidLoginPassword(password);

          const shouldBeValid = emailValid && passwordValid;

          expect(result.valid).toBe(shouldBeValid);
        },
      ),
      { numRuns: 500 },
    );
  });

  it('always accepts when email and password meet their constraints', () => {
    fc.assert(
      fc.property(
        validEmailArb,
        validLoginPasswordArb,
        (email, password) => {
          const result = validateLoginForm(email, password);
          expect(result.valid).toBe(true);
          expect(Object.keys(result.errors)).toHaveLength(0);
        },
      ),
      { numRuns: 200 },
    );
  });

  it('rejects when email is invalid', () => {
    fc.assert(
      fc.property(
        invalidEmailArb,
        validLoginPasswordArb,
        (email, password) => {
          const result = validateLoginForm(email, password);
          expect(result.valid).toBe(false);
          expect(result.errors.email).toBeDefined();
        },
      ),
      { numRuns: 100 },
    );
  });

  it('rejects when password is invalid (empty or > 128 chars)', () => {
    fc.assert(
      fc.property(
        validEmailArb,
        invalidLoginPasswordArb,
        (email, password) => {
          const result = validateLoginForm(email, password);
          expect(result.valid).toBe(false);
          expect(result.errors.password).toBeDefined();
        },
      ),
      { numRuns: 100 },
    );
  });

  it('returns errors object with keys only for invalid fields', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 0, maxLength: 300 }),
        fc.string({ minLength: 0, maxLength: 200 }),
        (email, password) => {
          const result = validateLoginForm(email, password);

          // Each error key should correspond to an actually invalid field
          if (result.errors.email) {
            expect(isValidEmail(email)).toBe(false);
          }
          if (result.errors.password) {
            expect(isValidLoginPassword(password)).toBe(false);
          }

          // If field is invalid, there should be an error for it
          if (!isValidEmail(email)) {
            expect(result.errors.email).toBeDefined();
          }
          if (!isValidLoginPassword(password)) {
            expect(result.errors.password).toBeDefined();
          }
        },
      ),
      { numRuns: 200 },
    );
  });
});
