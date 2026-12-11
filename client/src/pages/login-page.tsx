import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { toast } from 'sonner';
import { asApiError, isValidationError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { AuthLayout } from '@/components/auth-layout';
import { FieldError } from '@/components/field-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Enter your email address.')
    .email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.'),
});

type LoginValues = z.infer<typeof loginSchema>;

interface LocationState {
  from?: string;
}

export function LoginPage() {
  const { login, user, status } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const from = (location.state as LocationState | null)?.from;
  const destination = from ?? (user?.role === 'admin' ? '/admin' : '/');

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  if (status === 'authenticated' && user) {
    return <Navigate to={destination} replace />;
  }

  async function onSubmit(values: LoginValues) {
    setServerError(null);
    try {
      const signedIn = await login(values);
      toast.success(`Welcome back, ${signedIn.name.split(' ')[0]}.`);
      navigate(from ?? (signedIn.role === 'admin' ? '/admin' : '/'), { replace: true });
    } catch (cause) {
      const error = asApiError(cause);
      setServerError(error.message);
      if (isValidationError(error) && error.details?.fields) {
        for (const field of error.details.fields) {
          if (field.path === 'email' || field.path === 'password') {
            form.setError(field.path, { message: field.message });
          }
        }
      }
    }
  }

  return (
    <AuthLayout
      eyebrow="Welcome back"
      title={
        <>
          The seat is
          <br />
          <span className="display-soft italic text-accent-deep">still warm.</span>
        </>
      }
      intro="Sign in to book, add seats, or let a booking go. Your stubs are kept in one place."
      footer={
        <p>
          New to Admit One?{' '}
          <Link
            to="/register"
            state={location.state}
            className="font-semibold text-ink underline decoration-accent decoration-2 underline-offset-4 hover:text-accent-deep"
          >
            Create an account
          </Link>
        </p>
      }
    >
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-5">
        <div>
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            aria-invalid={Boolean(form.formState.errors.email)}
            {...form.register('email')}
          />
          <FieldError message={form.formState.errors.email?.message} />
        </div>

        <div>
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Your password"
              aria-invalid={Boolean(form.formState.errors.password)}
              className="pr-11"
              {...form.register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-muted transition-colors hover:text-ink"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          <FieldError message={form.formState.errors.password?.message} />
        </div>

        {serverError && (
          <p
            role="alert"
            className="rounded-[4px] border border-danger/35 bg-danger/5 px-4 py-2.5 text-sm text-danger-deep"
          >
            {serverError}
          </p>
        )}

        <Button
          type="submit"
          variant="primary"
          size="lg"
          className="w-full"
          disabled={form.formState.isSubmitting}
        >
          <LogIn className="h-4 w-4" aria-hidden="true" />
          {form.formState.isSubmitting ? 'Signing in…' : 'Sign in'}
        </Button>

        <p className="text-center font-mono text-[0.58rem] uppercase tracking-[0.12em] text-muted">
          Sessions last seven days · Secure, HttpOnly cookie
        </p>
      </form>
    </AuthLayout>
  );
}
