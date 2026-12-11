import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Check, Eye, EyeOff, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { asApiError, isValidationError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { AuthLayout } from '@/components/auth-layout';
import { FieldError } from '@/components/field-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Use at least 2 characters.')
      .max(80, 'Keep your name under 80 characters.'),
    email: z
      .string()
      .trim()
      .min(1, 'Enter your email address.')
      .email('Enter a valid email address.'),
    password: z
      .string()
      .min(10, 'Use at least 10 characters.')
      .max(72, 'Keep your password under 72 characters.')
      .regex(/[A-Za-z]/, 'Include at least one letter.')
      .regex(/\d/, 'Include at least one number.'),
    confirmPassword: z.string().min(1, 'Repeat your password.'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'Those passwords do not match.',
    path: ['confirmPassword'],
  });

type RegisterValues = z.infer<typeof registerSchema>;

interface LocationState {
  from?: string;
}

function PasswordRule({ met, children }: { met: boolean; children: string }) {
  return (
    <li
      className={cn(
        'flex items-center gap-1.5 text-[0.68rem] transition-colors',
        met ? 'text-moss' : 'text-muted',
      )}
    >
      <span
        className={cn(
          'flex h-3.5 w-3.5 items-center justify-center rounded-[4px] border',
          met ? 'border-moss bg-moss text-paper' : 'border-ink/20',
        )}
        aria-hidden="true"
      >
        {met && <Check className="h-2.5 w-2.5" />}
      </span>
      {children}
    </li>
  );
}

export function RegisterPage() {
  const { register: createAccount, user, status } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const from = (location.state as LocationState | null)?.from;

  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
  });

  const password = form.watch('password');

  if (status === 'authenticated' && user) {
    return <Navigate to={from ?? '/'} replace />;
  }

  async function onSubmit(values: RegisterValues) {
    setServerError(null);
    try {
      const signedIn = await createAccount({
        name: values.name,
        email: values.email,
        password: values.password,
      });
      toast.success(`Welcome to Admit One, ${signedIn.name.split(' ')[0]}.`);
      navigate(from ?? '/', { replace: true });
    } catch (cause) {
      const error = asApiError(cause);
      setServerError(error.message);
      if (isValidationError(error) && error.details?.fields) {
        for (const field of error.details.fields) {
          if (field.path === 'name' || field.path === 'email' || field.path === 'password') {
            form.setError(field.path, { message: field.message });
          }
        }
      }
    }
  }

  return (
    <AuthLayout
      eyebrow="A seat at the table"
      title={
        <>
          Start with one
          <br />
          <span className="display-soft italic text-accent-deep">good night.</span>
        </>
      }
      intro="An account takes a minute. After that, booking is two clicks and your tickets live in one tidy place."
      footer={
        <p>
          Already have an account?{' '}
          <Link
            to="/login"
            state={location.state}
            className="font-semibold text-ink underline decoration-accent decoration-2 underline-offset-4 hover:text-accent-deep"
          >
            Sign in
          </Link>
        </p>
      }
    >
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4.5">
        <div>
          <Label htmlFor="name">Your name</Label>
          <Input
            id="name"
            autoComplete="name"
            placeholder="Ada Lovelace"
            aria-invalid={Boolean(form.formState.errors.name)}
            {...form.register('name')}
          />
          <FieldError message={form.formState.errors.name?.message} />
        </div>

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
              autoComplete="new-password"
              placeholder="At least 10 characters"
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
          <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5">
            <PasswordRule met={password.length >= 10}>10+ characters</PasswordRule>
            <PasswordRule met={/[A-Za-z]/.test(password)}>One letter</PasswordRule>
            <PasswordRule met={/\d/.test(password)}>One number</PasswordRule>
          </ul>
        </div>

        <div>
          <Label htmlFor="confirmPassword">Confirm password</Label>
          <Input
            id="confirmPassword"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Once more, with feeling"
            aria-invalid={Boolean(form.formState.errors.confirmPassword)}
            {...form.register('confirmPassword')}
          />
          <FieldError message={form.formState.errors.confirmPassword?.message} />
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
          className="mt-2 w-full"
          disabled={form.formState.isSubmitting}
        >
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          {form.formState.isSubmitting ? 'Making your account…' : 'Create my account'}
        </Button>

        <p className="text-center text-[0.68rem] leading-relaxed text-muted">
          No newsletters unless you ask. No data sold. Just the calendar.
        </p>
      </form>
    </AuthLayout>
  );
}
