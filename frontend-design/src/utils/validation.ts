/**
 * Form validation utilities for authentication and chat forms.
 * Each validator returns a structured result with `valid` boolean and `errors` map.
 */

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

/**
 * Standard email regex pattern.
 * Validates format: local@domain with basic structural checks.
 */
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validates registration form input.
 *
 * Rules:
 * - name: 1-100 characters
 * - email: valid format, max 254 characters
 * - password: 8-128 characters
 *
 * @param name - User's display name
 * @param email - User's email address
 * @param password - User's chosen password
 * @returns ValidationResult with field-level errors
 */
export function validateRegistrationForm(
  name: string,
  email: string,
  password: string
): ValidationResult {
  const errors: Record<string, string> = {};

  // Name validation: 1-100 characters
  if (name.length < 1) {
    errors.name = 'Name is required';
  } else if (name.length > 100) {
    errors.name = 'Name must be 100 characters or less';
  }

  // Email validation: valid format and max 254 characters
  if (email.length < 1) {
    errors.email = 'Email is required';
  } else if (email.length > 254) {
    errors.email = 'Email must be 254 characters or less';
  } else if (!EMAIL_REGEX.test(email)) {
    errors.email = 'Please enter a valid email address';
  }

  // Password validation: 8-128 characters
  if (password.length < 8) {
    errors.password = 'Password must be at least 8 characters';
  } else if (password.length > 128) {
    errors.password = 'Password must be 128 characters or less';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Validates login form input.
 *
 * Rules:
 * - email: valid format, max 254 characters
 * - password: 1-128 characters
 *
 * @param email - User's email address
 * @param password - User's password
 * @returns ValidationResult with field-level errors
 */
export function validateLoginForm(
  email: string,
  password: string
): ValidationResult {
  const errors: Record<string, string> = {};

  // Email validation: valid format and max 254 characters
  if (email.length < 1) {
    errors.email = 'Email is required';
  } else if (email.length > 254) {
    errors.email = 'Email must be 254 characters or less';
  } else if (!EMAIL_REGEX.test(email)) {
    errors.email = 'Please enter a valid email address';
  }

  // Password validation: 1-128 characters
  if (password.length < 1) {
    errors.password = 'Password is required';
  } else if (password.length > 128) {
    errors.password = 'Password must be 128 characters or less';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Validates chat message content.
 *
 * Rules:
 * - Trimmed content must be 1-2000 characters
 * - Empty or whitespace-only strings are rejected
 * - Strings exceeding 2000 characters after trimming are rejected
 *
 * @param content - Raw message content input
 * @returns ValidationResult with field-level errors
 */
export function validateMessageContent(content: string): ValidationResult {
  const errors: Record<string, string> = {};
  const trimmed = content.trim();

  if (trimmed.length < 1) {
    errors.content = 'Message cannot be empty';
  } else if (trimmed.length > 2000) {
    errors.content = 'Message must be 2000 characters or less';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}
