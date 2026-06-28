'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import Link from 'next/link';

import { register } from '@/services/auth.service';
import { validateRegistrationForm } from '@/utils/validation';
import { FormFieldError } from '@/components/feedback/FormFieldError';

const C = {
  primary: "#ec4899",
  headerColor: "#ffffff",
  paraColor: "#9ca3af",
  gradient: "linear-gradient(to right, #c084fc, #ec4899)",
};

interface RegisterFormProps {
  onSuccess?: () => void;
}

/**
 * RegisterForm matching the Figma design:
 * - Large rounded inputs with icon prefix
 * - Password with eye toggle
 * - Gradient "Create Free Account" button
 * - Terms text + sign in link + back link
 */
export function RegisterForm({ onSuccess }: RegisterFormProps) {
  const router = useRouter();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);

  const getValidation = useCallback(() => {
    return validateRegistrationForm(name, email, password);
  }, [name, email, password]);

  const isFormValid = getValidation().valid;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setGeneralError(null);

    const validation = getValidation();
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});
    setIsLoading(true);

    try {
      await register({ name, email, password });

      toast.success('Account created successfully! Please log in.', { duration: 5000 });
      if (onSuccess) onSuccess();
      router.push('/login');
    } catch (error: unknown) {
      if (isAxiosError(error)) {
        const status = error.response?.status;
        if (status === 409) {
          setFieldErrors({ email: 'This email is already registered' });
        } else if (status === 400) {
          const errorData = error.response?.data as { error?: { message?: string } } | undefined;
          setFieldErrors({ email: errorData?.error?.message || 'Invalid registration data' });
        } else {
          setGeneralError('Something went wrong. Please try again later.');
        }
      } else {
        setGeneralError('Unable to connect. Please check your connection.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="w-full flex flex-col gap-5">
      {/* General error */}
      {generalError && (
        <div
          role="alert"
          className="rounded-xl border p-3 text-sm"
          style={{ backgroundColor: 'rgba(220,38,38,0.1)', borderColor: 'rgba(220,38,38,0.3)', color: '#f87171' }}
        >
          {generalError}
        </div>
      )}

      {/* Username field */}
      <div className="w-full">
        <label htmlFor="register-name" className="sr-only">Username</label>
        <div className="relative">
          <div className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="1.8">
              <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/>
            </svg>
          </div>
          <input
            id="register-name"
            type="text"
            placeholder="Username"
            value={name}
            onChange={(e) => { setName(e.target.value); if (fieldErrors.name) setFieldErrors(p => { const n = {...p}; delete n.name; return n; }); }}
            disabled={isLoading}
            autoComplete="name"
            className="w-full h-13 rounded-xl pl-14 pr-4 text-base border focus:outline-none transition-colors"
            style={{ backgroundColor: 'rgba(255,255,255,0.06)', borderColor: fieldErrors.name ? 'rgba(220,38,38,0.5)' : 'rgba(255,255,255,0.12)', color: '#ffffff' }}
            onFocus={(e) => { if (!fieldErrors.name) e.currentTarget.style.borderColor = '#ec489988'; }}
            onBlur={(e) => { e.currentTarget.style.borderColor = fieldErrors.name ? 'rgba(220,38,38,0.5)' : 'rgba(255,255,255,0.12)'; }}
          />
        </div>
        <FormFieldError message={fieldErrors.name} fieldId="register-name" />
      </div>

      {/* Email field */}
      <div className="w-full">
        <label htmlFor="register-email" className="sr-only">Email</label>
        <div className="relative">
          <div className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="1.8">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
              <polyline points="22,6 12,13 2,6"/>
            </svg>
          </div>
          <input
            id="register-email"
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => { setEmail(e.target.value); if (fieldErrors.email) setFieldErrors(p => { const n = {...p}; delete n.email; return n; }); }}
            disabled={isLoading}
            autoComplete="email"
            className="w-full h-13 rounded-xl pl-14 pr-4 text-base border focus:outline-none transition-colors"
            style={{ backgroundColor: 'rgba(255,255,255,0.06)', borderColor: fieldErrors.email ? 'rgba(220,38,38,0.5)' : 'rgba(255,255,255,0.12)', color: '#ffffff' }}
            onFocus={(e) => { if (!fieldErrors.email) e.currentTarget.style.borderColor = '#ec489988'; }}
            onBlur={(e) => { e.currentTarget.style.borderColor = fieldErrors.email ? 'rgba(220,38,38,0.5)' : 'rgba(255,255,255,0.12)'; }}
          />
        </div>
        <FormFieldError message={fieldErrors.email} fieldId="register-email" />
      </div>

      {/* Password field */}
      <div className="w-full">
        <label htmlFor="register-password" className="sr-only">Password</label>
        <div className="relative">
          <div className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="1.8">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
              <path d="M7 11V7a5 5 0 0110 0v4"/>
            </svg>
          </div>
          <input
            id="register-password"
            type={showPassword ? 'text' : 'password'}
            placeholder="Password"
            value={password}
            onChange={(e) => { setPassword(e.target.value); if (fieldErrors.password) setFieldErrors(p => { const n = {...p}; delete n.password; return n; }); }}
            disabled={isLoading}
            autoComplete="new-password"
            className="w-full h-13 rounded-xl pl-14 pr-12 text-base border focus:outline-none transition-colors"
            style={{ backgroundColor: 'rgba(255,255,255,0.06)', borderColor: fieldErrors.password ? 'rgba(220,38,38,0.5)' : 'rgba(255,255,255,0.12)', color: '#ffffff' }}
            onFocus={(e) => { if (!fieldErrors.password) e.currentTarget.style.borderColor = '#ec489988'; }}
            onBlur={(e) => { e.currentTarget.style.borderColor = fieldErrors.password ? 'rgba(220,38,38,0.5)' : 'rgba(255,255,255,0.12)'; }}
          />
          {/* Eye toggle */}
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-4 top-1/2 -translate-y-1/2"
            style={{ color: C.paraColor }}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            )}
          </button>
        </div>
        <FormFieldError message={fieldErrors.password} fieldId="register-password" />
      </div>

      {/* Terms */}
      <p className="text-[11px] text-center leading-relaxed" style={{ color: C.paraColor + '99' }}>
        By continuing you confirm that you are over 18 years old and agree to our{' '}
        <span className="underline cursor-pointer" style={{ color: C.paraColor }}>Terms of Service</span> and{' '}
        <span className="underline cursor-pointer" style={{ color: C.paraColor }}>Privacy Policy</span>.
      </p>

      {/* Submit button — gradient pill */}
      <button
        type="submit"
        disabled={!isFormValid || isLoading}
        className="w-full h-12 rounded-full text-base font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        style={{ background: C.gradient }}
      >
        {isLoading ? (
          <>
            <Loader2 className="animate-spin" size={18} />
            Creating account...
          </>
        ) : (
          'Create Free Account'
        )}
      </button>

      {/* Sign in link */}
      <p className="text-sm text-center" style={{ color: C.paraColor }}>
        Already have an account?{' '}
        <Link href="/login" className="font-semibold" style={{ color: C.primary }}>
          Sign In
        </Link>
      </p>

      {/* Back link */}
      <Link
        href="/characters"
        className="text-sm text-center flex items-center justify-center gap-1"
        style={{ color: C.paraColor }}
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>
        Back
      </Link>
    </form>
  );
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
