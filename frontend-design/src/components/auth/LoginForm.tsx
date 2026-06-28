'use client';

import { useState, useCallback, useId } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Label } from '@/components/ui/label';
import { validateLoginForm } from '@/utils/validation';
import { login } from '@/services/auth.service';
import { useAppDispatch } from '@/store/hooks';
import { setUser } from '@/store/slices/authSlice';
import { Loader2 } from 'lucide-react';
import { FormFieldError } from '@/components/feedback/FormFieldError';

export interface LoginFormProps {
  /** URL to redirect after successful login. Overrides ?redirect= search param. */
  redirectUrl?: string;
}

export function LoginForm({ redirectUrl }: LoginFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();

  const emailId = useId();
  const passwordId = useId();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Validate on each render for button enable/disable
  const { valid } = validateLoginForm(email, password);

  // Validate a single field and update fieldErrors for blur event
  const validateField = useCallback(
    (field: string) => {
      const validation = validateLoginForm(email, password);
      if (validation.errors[field]) {
        setFieldErrors((prev) => ({ ...prev, [field]: validation.errors[field] }));
      } else {
        setFieldErrors((prev) => {
          const next = { ...prev };
          delete next[field];
          return next;
        });
      }
    },
    [email, password]
  );

  // Handle blur - validate the field
  const handleBlur = useCallback(
    (field: string) => {
      validateField(field);
    },
    [validateField]
  );

  const handleSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      setGeneralError(null);
      setFieldErrors({});

      // Client-side validation on submit
      const validation = validateLoginForm(email, password);
      if (!validation.valid) {
        setFieldErrors(validation.errors);
        return;
      }

      setIsSubmitting(true);

      try {
        // Step 1: Call login endpoint
        const loginResponse = await login({ email, password });

        // Step 2: Decode user ID from JWT and store user info
        // Backend doesn't have a /me endpoint — extract sub (user_id) from token
        let userId = '';
        try {
          const payload = JSON.parse(atob(loginResponse.access_token.split('.')[1]));
          userId = payload.sub || '';
        } catch {
          // If JWT decode fails, continue with empty ID
        }

        // Step 3: Store auth state with available info
        dispatch(
          setUser({
            user: { id: userId, name: email.split('@')[0], email, tier: 'free' },
            accessToken: loginResponse.access_token,
          })
        );

        // Step 4: Redirect to destination
        const destination =
          redirectUrl || searchParams.get('redirect') || '/characters';
        router.push(destination);
      } catch (error: unknown) {
        setIsSubmitting(false);

        // Determine error type from response
        if (isAxiosLikeError(error)) {
          const status = error.response?.status;

          if (status === 401) {
            // Invalid credentials — generic message (don't reveal which field)
            setGeneralError('Invalid email or password');
          } else if (status && status >= 500) {
            // Server error
            setGeneralError('Connection error. Please try again.');
          } else {
            // Other error
            setGeneralError('Connection error. Please try again.');
          }
        } else {
          // Network error or unknown
          setGeneralError('Connection error. Please try again.');
        }
      }
    },
    [email, password, dispatch, router, searchParams, redirectUrl]
  );

  return (
    <form onSubmit={handleSubmit} noValidate className="w-full flex flex-col gap-4">
      {/* General error alert */}
      {generalError && (
        <div
          role="alert"
          className="rounded-xl border p-3 text-sm animate-in fade-in duration-200"
          style={{
            backgroundColor: 'rgba(220,38,38,0.1)',
            borderColor: 'rgba(220,38,38,0.3)',
            color: '#f87171',
          }}
        >
          {generalError}
        </div>
      )}

      {/* Email field */}
      <div className="w-full">
        <Label htmlFor={emailId} className="sr-only">Email</Label>
        <div className="relative">
          <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="1.8">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
              <polyline points="22,6 12,13 2,6"/>
            </svg>
          </div>
          <input
            id={emailId}
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldErrors.email) {
                setFieldErrors((prev) => { const next = { ...prev }; delete next.email; return next; });
              }
            }}
            onBlur={() => handleBlur('email')}
            aria-invalid={!!fieldErrors.email || undefined}
            aria-describedby={fieldErrors.email ? `${emailId}-error` : undefined}
            disabled={isSubmitting}
            autoComplete="email"
            className="w-full h-11 rounded-xl pl-9 pr-4 text-sm border focus:outline-none transition-colors"
            style={{ backgroundColor: 'rgba(255,255,255,0.06)', borderColor: fieldErrors.email ? 'rgba(220,38,38,0.5)' : 'rgba(255,255,255,0.12)', color: '#ffffff' }}
            onFocus={(e) => { if (!fieldErrors.email) e.currentTarget.style.borderColor = '#ec489988'; }}
          />
        </div>
        <FormFieldError message={fieldErrors.email} fieldId={emailId} />
      </div>

      {/* Password field */}
      <div className="w-full">
        <Label htmlFor={passwordId} className="sr-only">Password</Label>
        <div className="relative">
          <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="1.8">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
              <path d="M7 11V7a5 5 0 0110 0v4"/>
            </svg>
          </div>
          <input
            id={passwordId}
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (fieldErrors.password) {
                setFieldErrors((prev) => { const next = { ...prev }; delete next.password; return next; });
              }
            }}
            onBlur={() => handleBlur('password')}
            aria-invalid={!!fieldErrors.password || undefined}
            aria-describedby={fieldErrors.password ? `${passwordId}-error` : undefined}
            disabled={isSubmitting}
            autoComplete="current-password"
            className="w-full h-11 rounded-xl pl-9 pr-4 text-sm border focus:outline-none transition-colors"
            style={{ backgroundColor: 'rgba(255,255,255,0.06)', borderColor: fieldErrors.password ? 'rgba(220,38,38,0.5)' : 'rgba(255,255,255,0.12)', color: '#ffffff' }}
            onFocus={(e) => { if (!fieldErrors.password) e.currentTarget.style.borderColor = '#ec489988'; }}
          />
        </div>
        <FormFieldError message={fieldErrors.password} fieldId={passwordId} />
      </div>

      {/* Submit button */}
      <button
        type="submit"
        disabled={!valid || isSubmitting}
        className="w-full h-11 rounded-xl text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        style={{ background: 'linear-gradient(to right, #c084fc, #ec4899)' }}
      >
        {isSubmitting ? (
          <>
            <Loader2 className="animate-spin" size={16} />
            Signing in…
          </>
        ) : (
          'Sign In'
        )}
      </button>
    </form>
  );
}

/**
 * Type guard to check if an error looks like an Axios error with a response.
 */
function isAxiosLikeError(
  error: unknown
): error is { response?: { status?: number; data?: unknown } } {
  return (
    typeof error === 'object' &&
    error !== null &&
    'response' in error
  );
}

export default LoginForm;
