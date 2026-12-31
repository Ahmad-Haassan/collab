import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, Eye, EyeOff, Loader2, Sparkles } from 'lucide-react';
import { isMockApiEnabled } from '@/api/client';
import { DEMO_CREDENTIALS } from '@/api/mock/seedData';
import { Avatar, BrandMark } from '@/components/ui/BrandMark';
import { ErrorAlert } from '@/components/ui/Feedback';
import { useAuth } from '@/context/AuthContext';
import type { ApiError } from '@/types/domain';

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

type LoginValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const fromPath = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/dashboard';

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: LoginValues) => {
    setServerError(null);
    try {
      await login(values);
      navigate(fromPath, { replace: true });
    } catch (err) {
      const apiErr = err as ApiError;
      setServerError(apiErr?.message || 'Unable to sign in. Check your credentials.');
    }
  };

  const fillDemo = () => {
    setValue('email', DEMO_CREDENTIALS.email, { shouldValidate: true });
    setValue('password', DEMO_CREDENTIALS.password, { shouldValidate: true });
    setServerError(null);
  };

  return (
    <div className="min-h-screen bg-[#0E0F13] text-[#F5F6F8] grid lg:grid-cols-12">
      {/* Left Preview Rail */}
      <aside className="hidden lg:flex lg:col-span-6 flex-col justify-between border-r border-[#20222A] bg-[#0A0B0E] p-12">
        <BrandMark />

        <div className="max-w-md space-y-6">
          <div className="space-y-2">
            <h1 className="text-3xl font-semibold tracking-[-0.02em] text-white">
              Split group bills without spreadsheets.
            </h1>
            <p className="text-sm leading-6 text-[#9CA3AF]">
              Track dinners, fuel, trips, and flat utilities in one place. See exact balances and settle up in minimum transfers.
            </p>
          </div>

          {/* Static preview matching the main BillSplit balance card */}
          <div className="bs-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-white">University Friends</span>
              <span className="text-xs text-[#9CA3AF]">4 members</span>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2.5">
                  <Avatar initials="AZ" tone="crimson" size="xs" />
                  <span>Abdullah (You)</span>
                </span>
                <span className="font-mono-num font-medium text-[#22C55E]">+ Rs. 1,200</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2.5">
                  <Avatar initials="AH" tone="crimson" size="xs" />
                  <span>Ahmed</span>
                </span>
                <span className="font-mono-num font-medium text-[#F87171]">- Rs. 800</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2.5">
                  <Avatar initials="AL" tone="slate" size="xs" />
                  <span>Ali</span>
                </span>
                <span className="font-mono-num font-medium text-[#F87171]">- Rs. 400</span>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-[#24262F] bg-[#1B1D24] px-3.5 py-2.5">
              <CheckCircle2 className="h-5 w-5 text-[#22C55E]" aria-hidden="true" />
              <div className="text-xs">
                <p className="text-[#9CA3AF]">Abdullah should receive</p>
                <p className="font-mono-num text-sm font-semibold text-[#22C55E]">Rs. 1,200</p>
              </div>
            </div>
          </div>
        </div>

        <p className="text-xs text-[#717787]">
          Exact integer-unit splits · Equal, percentage, and custom shares
        </p>
      </aside>

      {/* Right Auth Form */}
      <main className="lg:col-span-6 flex flex-col items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden">
            <BrandMark />
          </div>

          <div className="bs-card p-7 sm:p-8 space-y-6">
            <div>
              <h2 className="text-2xl font-semibold tracking-[-0.015em] text-white">Sign in</h2>
              <p className="mt-1 text-sm text-[#9CA3AF]">
                Enter your account details to open your shared groups.
              </p>
            </div>

            <ErrorAlert message={serverError} />

            <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="login-email" className="block text-sm font-medium text-[#D1D5DB]">
                  Email
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="abdullah@example.com"
                  className="bs-input w-full px-3.5 py-2.5 text-sm"
                  aria-invalid={Boolean(errors.email)}
                  {...register('email')}
                />
                {errors.email && (
                  <p className="text-xs text-[#F87171]" role="alert">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="login-password" className="block text-sm font-medium text-[#D1D5DB]">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    className="bs-input w-full px-3.5 py-2.5 pr-10 text-sm"
                    aria-invalid={Boolean(errors.password)}
                    {...register('password')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#9CA3AF] hover:text-white"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-xs text-[#F87171]" role="alert">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#E0243C] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#C81E34] disabled:opacity-60"
              >
                {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {isSubmitting ? 'Signing in...' : 'Sign in'}
              </button>
            </form>

            {isMockApiEnabled() && (
              <div className="rounded-xl border border-[#24262F] bg-[#1A1C23] p-3.5 flex items-center justify-between gap-3">
                <div className="text-xs text-[#9CA3AF]">
                  <p className="font-medium text-[#E5E7EB]">Demo mode active</p>
                  <p className="font-mono-num mt-0.5 text-[11px]">{DEMO_CREDENTIALS.email}</p>
                </div>
                <button
                  type="button"
                  onClick={fillDemo}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E0243C]/60 bg-[#E0243C]/10 px-3 py-1.5 text-xs font-medium text-[#FDA4AF] transition-colors hover:bg-[#E0243C]/20"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Fill demo
                </button>
              </div>
            )}

            <p className="text-center text-sm text-[#9CA3AF]">
              New to BillSplit?{' '}
              <Link to="/register" className="font-medium text-[#FB7185] hover:text-[#FDA4AF]">
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
