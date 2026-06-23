'use client';

import { useId } from 'react';

export interface FormFieldErrorProps {
  /** The error message to display. Only renders when truthy. */
  message: string | undefined;
  /** The ID of the associated form field (used for aria-describedby linking). */
  fieldId: string;
}

/**
 * Reusable inline error message component for form fields.
 *
 * Displays error text in destructive color with a fade-in animation (within 200ms).
 * Uses `role="alert"` for immediate screen reader announcement.
 * Connect to a form field via aria-describedby={`${fieldId}-error`}.
 */
export function FormFieldError({ message, fieldId }: FormFieldErrorProps) {
  if (!message) return null;

  return (
    <p
      id={`${fieldId}-error`}
      role="alert"
      aria-live="polite"
      className="text-sm text-destructive animate-in fade-in duration-200 mt-1"
    >
      {message}
    </p>
  );
}

export default FormFieldError;
