'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@/components/ui/card';
import { register } from '@/services/auth.service';
import { validateRegistrationForm } from '@/utils/validation';
import { FormFieldError } from '@/components/feedback/FormFieldError';

interface RegisterFormProps {
  onSuccess?: () => void;
}

export function RegisterForm({ onSuccess }: RegisterFormProps) {
  const router = useRouter();

  // Form field state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Track which fields have been touched (blurred)
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  // UI state
  const [isLoading, setIsLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);

  // Validate all fields and return whether form is valid
  const getValidation = useCallback(() => {
    return validateRegistrationForm(name, email, password);
  }, [name, email, password]);

  // Check if form is currently valid (for button disabled state)
  const isFormValid = getValidation().valid;

  // Validate a single field and update fieldErrors for blur event
  const validateField = useCallback(
    (field: string) => {
      const validation = getValidation();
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
    [getValidation]
  );

  // Handle blur - mark field as touched and validate
  const handleBlur = useCallback(
    (field: string) => {
      setTouched((prev) => ({ ...prev, [field]: true }));
      validateField(field);
    },
    [validateField]
  );

  // Handle field change - clear field-specific error on change
  const handleNameChange = (value: string) => {
    setName(value);
    if (fieldErrors.name) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next.name;
        return next;
      });
    }
  };

  const handleEmailChange = (value: string) => {
    setEmail(value);
    if (fieldErrors.email) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next.email;
        return next;
      });
    }
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    if (fieldErrors.password) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next.password;
        return next;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setGeneralError(null);

    // Mark all fields as touched on submit
    setTouched({ name: true, email: true, password: true });

    // Client-side validation
    const validation = getValidation();
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});
    setIsLoading(true);

    try {
      await register({ name, email, password });

      // 201 success - redirect to login with success toast
      toast.success('Account created successfully! Please log in.', {
        duration: 5000,
      });

      if (onSuccess) {
        onSuccess();
      }

      router.push('/login');
    } catch (error: unknown) {
      // Preserve form data on all errors
      if (isNetworkError(error)) {
        setGeneralError(
          'Unable to connect to the server. Please check your internet connection and try again.'
        );
      } else if (isAxiosError(error)) {
        const status = error.response?.status;
        const errorData = error.response?.data as
          | { error?: { message?: string; code?: string } }
          | undefined;

        if (status === 409) {
          // Email already registered - display adjacent to email field
          setFieldErrors({ email: 'This email is already registered' });
        } else if (status === 400) {
          // Bad request - extract field error from backend message
          const message =
            errorData?.error?.message || 'Invalid registration data';
          // Display adjacent to the relevant field (default to general if can't determine)
          setFieldErrors({ email: message });
        } else {
          // Other server errors
          setGeneralError('Something went wrong. Please try again later.');
        }
      } else {
        setGeneralError('An unexpected error occurred. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="text-2xl font-bold">Create Account</CardTitle>
        <CardDescription>
          Sign up to start chatting with AI characters
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit} noValidate>
        <CardContent className="space-y-4">
          {/* General error banner for network issues */}
          {generalError && (
            <div
              role="alert"
              className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive"
            >
              {generalError}
            </div>
          )}

          {/* Name field */}
          <div className="space-y-2">
            <Label htmlFor="register-name">Name</Label>
            <Input
              id="register-name"
              type="text"
              placeholder="Your display name"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              onBlur={() => handleBlur('name')}
              aria-invalid={!!fieldErrors.name || undefined}
              aria-describedby={
                fieldErrors.name ? 'register-name-error' : undefined
              }
              disabled={isLoading}
              autoComplete="name"
            />
            <FormFieldError
              message={fieldErrors.name}
              fieldId="register-name"
            />
          </div>

          {/* Email field */}
          <div className="space-y-2">
            <Label htmlFor="register-email">Email</Label>
            <Input
              id="register-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => handleEmailChange(e.target.value)}
              onBlur={() => handleBlur('email')}
              aria-invalid={!!fieldErrors.email || undefined}
              aria-describedby={
                fieldErrors.email ? 'register-email-error' : undefined
              }
              disabled={isLoading}
              autoComplete="email"
            />
            <FormFieldError
              message={fieldErrors.email}
              fieldId="register-email"
            />
          </div>

          {/* Password field */}
          <div className="space-y-2">
            <Label htmlFor="register-password">Password</Label>
            <Input
              id="register-password"
              type="password"
              placeholder="At least 8 characters"
              value={password}
              onChange={(e) => handlePasswordChange(e.target.value)}
              onBlur={() => handleBlur('password')}
              aria-invalid={!!fieldErrors.password || undefined}
              aria-describedby={
                fieldErrors.password ? 'register-password-error' : undefined
              }
              disabled={isLoading}
              autoComplete="new-password"
            />
            <FormFieldError
              message={fieldErrors.password}
              fieldId="register-password"
            />
          </div>
        </CardContent>

        <CardFooter className="flex flex-col gap-4">
          <Button
            type="submit"
            className="w-full"
            disabled={!isFormValid || isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Creating account...
              </>
            ) : (
              'Create Account'
            )}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}

// Type guard helpers for error handling
function isNetworkError(error: unknown): boolean {
  if (typeof error === 'object' && error !== null) {
    const err = error as { code?: string; message?: string; request?: unknown; response?: unknown };
    // Axios network error: has request but no response
    if (err.code === 'ERR_NETWORK' || err.code === 'ECONNABORTED') {
      return true;
    }
    if (err.request && !err.response) {
      return true;
    }
    if (err.message?.includes('Network Error')) {
      return true;
    }
  }
  return false;
}

function isAxiosError(
  error: unknown
): error is { response: { status: number; data: unknown }; request: unknown } {
  return (
    typeof error === 'object' &&
    error !== null &&
    'response' in error &&
    typeof (error as { response?: unknown }).response === 'object' &&
    (error as { response: { status?: unknown } }).response?.status !== undefined
  );
}
