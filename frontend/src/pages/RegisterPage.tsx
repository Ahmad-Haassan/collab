import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Check, Eye, EyeOff, Loader2 } from 'lucide-react';
import { BrandMark } from '@/components/ui/BrandMark';
import { ErrorAlert } from '@/components/ui/Feedback';
import { useAuth } from '@/context/AuthContext';
import { CURRENCY_OPTIONS } from '@/lib/currency';
import type { ApiError } from '@/types/domain';

const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter your full name (at least 2 characters).'),
    email: z.string().trim().email('Enter a valid email address.'),
    password: z.string().min(8, 'Password must be at least 8 characters.'),
    confirmPassword: z.string(),
    defaultCurrency: z.enum(['PKR', 'USD', 'EUR', 'GBP']),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });

type RegisterValues = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const { register: registerAccount } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      defaultCurrency: 'PKR',
    },
  });

  const passwordValue = watch('password');
  const hasMinLen = passwordValue.length >= 8;
  const hasNumber = /\d/.test(passwordValue);

  const onSubmit = async (values: RegisterValues) => {
    setServerError(null);
    try {
      await registerAccount({
        name: values.name,
        email: values.email,
        password: values.password,
        defaultCurrency: values.defaultCurrency,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const apiErr = err as ApiError;
      setServerError(apiErr?.message || 'Registration failed. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-[#0E0F13] text-[#F5F6F8] flex flex-col items-center justify-center p-6 sm:p-10">
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-center">
          <BrandMark />
        </div>

        <div className="bs-card p-7 sm:p-8 space-y-5">
          <div>
            <h1 className="text-2xl font-semibold tracking-[-0.015em] text-white">
              Create your account
            </h1>
            <p className="mt-1 text-sm text-[#9CA3AF]">
              Start tracking shared expenses with roommates, classmates, and trip groups.
            </p>
          </div>

          <ErrorAlert message={serverError} />

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="reg-name" className="block text-sm font-medium text-[#D1D5DB]">
                Full name
              </label>
              <input
                id="reg-name"
                type="text"
                autoComplete="name"
                placeholder="Abdullah Khan"
                className="bs-input w-full px-3.5 py-2.5 text-sm"
                {...register('name')}
              />
              {errors.name && (
                <p className="text-xs text-[#F87171]" role="alert">
                  {errors.name.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reg-email" className="block text-sm font-medium text-[#D1D5DB]">
                Email
              </label>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                className="bs-input w-full px-3.5 py-2.5 text-sm"
                {...register('email')}
              />
              {errors.email && (
                <p className="text-xs text-[#F87171]" role="alert">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reg-currency" className="block text-sm font-medium text-[#D1D5DB]">
                Default currency
              </label>
              <select
                id="reg-currency"
                className="bs-input w-full px-3.5 py-2.5 text-sm"
                {...register('defaultCurrency')}
              >
                {CURRENCY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value} className="bg-[#15161B]">
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reg-password" className="block text-sm font-medium text-[#D1D5DB]">
                Password
              </label>
              <div className="relative">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  className="bs-input w-full px-3.5 py-2.5 pr-10 text-sm"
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
              <div className="flex items-center gap-4 pt-1 text-xs">
                <span className={hasMinLen ? 'text-[#22C55E] flex items-center gap-1' : 'text-[#717787] flex items-center gap-1'}>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  8+ characters
                </span>
                <span className={hasNumber ? 'text-[#22C55E] flex items-center gap-1' : 'text-[#717787] flex items-center gap-1'}>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Includes a number
                </span>
              </div>
              {errors.password && (
                <p className="text-xs text-[#F87171]" role="alert">
                  {errors.password.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reg-confirm" className="block text-sm font-medium text-[#D1D5DB]">
                Confirm password
              </label>
              <input
                id="reg-confirm"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Repeat your password"
                className="bs-input w-full px-3.5 py-2.5 text-sm"
                {...register('confirmPassword')}
              />
              {errors.confirmPassword && (
                <p className="text-xs text-[#F87171]" role="alert">
                  {errors.confirmPassword.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#E0243C] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#C81E34] disabled:opacity-60"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isSubmitting ? 'Creating account...' : 'Create account'}
            </button>
          </form>

          <p className="text-center text-sm text-[#9CA3AF]">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-[#FB7185] hover:text-[#FDA4AF]">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
