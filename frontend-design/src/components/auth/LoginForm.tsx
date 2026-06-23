'use client';

import { useState, useCallback, useId } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card';
import { validateLoginForm } from '@/utils/validation';
import { login, getMe } from '@/services/auth.service';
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

  // Track which fields have been touched (blurred)
  const [touched, setTouched] = useState<Record<string, boolean>>({});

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

  // Handle blur - mark field as touched and validate
  const handleBlur = useCallback(
    (field: string) => {
      setTouched((prev) => ({ ...prev, [field]: true }));
      validateField(field);
    },
    [validateField]
  );

  const handleSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      setGeneralError(null);
      setFieldErrors({});

      // Mark all fields as touched on submit
      setTouched({ email: true, password: true });

      // Client-side validation
      const validation = validateLoginForm(email, password);
      if (!validation.valid) {
        setFieldErrors(validation.errors);
        return;
      }

      setIsSubmitting(true);

      try {
        // Step 1: Call login endpoint
        const loginResponse = await login({ email, password });

        // Step 2: Store access_token temporarily for the getMe call
        // The interceptor reads from Redux, so dispatch first
        dispatch(
          setUser({
            user: { id: '', name: '', email: '', tier: '' },
            accessToken: loginResponse.access_token,
          })
        );

        // Step 3: Fetch user profile
        try {
          const profile = await getMe();

          // Step 4: Update authSlice with real profile data
          dispatch(
            setUser({
              user: profile,
              accessToken: loginResponse.access_token,
            })
          );

          // Step 5: Redirect to destination
          const destination =
            redirectUrl || searchParams.get('redirect') || '/characters';
          router.push(destination);
        } catch {
          // Profile fetch failed — show error, don't redirect
          setGeneralError('Could not load profile. Please try again.');
          setIsSubmitting(false);
        }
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
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="text-2xl">Sign In</CardTitle>
        <CardDescription>
          Enter your credentials to access your account
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} noValidate>
          {/* General error alert — used for 401 "Invalid email or password" */}
          {generalError && (
            <div
              role="alert"
              className="mb-4 rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive animate-in fade-in duration-200"
            >
              {generalError}
            </div>
          )}

          <div className="flex flex-col gap-4">
            {/* Email field */}
            <div className="flex flex-col gap-2">
              <Label htmlFor={emailId}>Email</Label>
              <Input
                id={emailId}
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) {
                    setFieldErrors((prev) => {
                      const next = { ...prev };
                      delete next.email;
                      return next;
                    });
                  }
                }}
                onBlur={() => handleBlur('email')}
                aria-invalid={!!fieldErrors.email || undefined}
                aria-describedby={
                  fieldErrors.email ? `${emailId}-error` : undefined
                }
                disabled={isSubmitting}
                autoComplete="email"
              />
              <FormFieldError
                message={fieldErrors.email}
                fieldId={emailId}
              />
            </div>

            {/* Password field */}
            <div className="flex flex-col gap-2">
              <Label htmlFor={passwordId}>Password</Label>
              <Input
                id={passwordId}
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) {
                    setFieldErrors((prev) => {
                      const next = { ...prev };
                      delete next.password;
                      return next;
                    });
                  }
                }}
                onBlur={() => handleBlur('password')}
                aria-invalid={!!fieldErrors.password || undefined}
                aria-describedby={
                  fieldErrors.password ? `${passwordId}-error` : undefined
                }
                disabled={isSubmitting}
                autoComplete="current-password"
              />
              <FormFieldError
                message={fieldErrors.password}
                fieldId={passwordId}
              />
            </div>

            {/* Submit button */}
            <Button
              type="submit"
              size="lg"
              className="w-full mt-2"
              disabled={!valid || isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="animate-spin" />
                  Signing in…
                </>
              ) : (
                'Sign In'
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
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
