import { useState } from 'react';
import { toast } from 'sonner';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence, type Variants } from 'motion/react';
import { useAuth } from '@/hooks/use-auth';
import { resendOtpApi } from '@/services/authService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import ForgotPasswordDialog from '@/components/ForgotPasswordDialog';
import Logo from '@/components/brand/Logo';

export default function Auth() {
  const location = useLocation();
  const [isSignUp, setIsSignUp] = useState(location.pathname === '/signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ [k: string]: string }>({});
  const { login, signup } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const navigate = useNavigate();

  // Follow /login <-> /signup navigation (back button, navbar links).
  const [lastPath, setLastPath] = useState(location.pathname);
  if (lastPath !== location.pathname) {
    setLastPath(location.pathname);
    setIsSignUp(location.pathname === '/signup');
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});

    const errors: { [k: string]: string } = {};
    if (!validateEmail(email)) errors.email = 'Enter a valid email';
    if (!password) errors.password = 'Enter your password';
    if (Object.keys(errors).length) {
      setFieldErrors(errors);
      return;
    }

    if (isSubmitting) return;
    setIsSubmitting(true);
    setIsLoading(true);
    try {
      await login(email, password);
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from && from.startsWith('/') ? from : '/', { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not sign in.';
      if (/not verified/i.test(msg)) {
        // Signup codes expire, so send a fresh one before asking for it.
        try {
          await resendOtpApi(email);
          toast.info('Verify your email to continue. We sent a code to your inbox.');
        } catch {
          toast.error('Your email is not verified yet. Use "Resend code" on the next screen.');
        }
        navigate(`/verify-otp?email=${encodeURIComponent(email)}`);
        return;
      }
      setError(msg);
    } finally {
      setIsLoading(false);
      setIsSubmitting(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});

    const errors: { [k: string]: string } = {};
    if (!name.trim()) errors.name = 'Full name is required';
    if (!validateEmail(email)) errors.email = 'Enter a valid email';
    if (phone && !validatePhone(phone)) errors.phone = 'Enter a valid phone number';
    if (password.length < 8) errors.password = 'Password must be at least 8 characters';
    if (password !== confirmPassword) errors.confirmPassword = 'Passwords do not match';

    if (Object.keys(errors).length) {
      setFieldErrors(errors);
      return;
    }

    if (isSubmitting) return;
    setIsSubmitting(true);
    setIsLoading(true);
    try {
      await signup(name.trim(), email, password, phone);
      navigate(`/verify-otp?email=${encodeURIComponent(email)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create your account.');
    } finally {
      setIsLoading(false);
      setIsSubmitting(false);
    }
  };

  const switchMode = () => {
    const newMode = !isSignUp;
    setIsSignUp(newMode);
    setError('');
    setEmail('');
    setPassword('');
    setName('');
    setConfirmPassword('');
    setPhone('');
    navigate(newMode ? '/signup' : '/login', { replace: true });
  };

  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0, scale: 0.95 },
    visible: {
      opacity: 1,
      scale: 1,
    },
  };

  // When isSignUp=false (Sign In page): overlay sits on the RIGHT side covering the Sign Up form
  // When isSignUp=true  (Sign Up page): overlay slides to the LEFT side covering the Sign In form
  const overlayVariants = {
    signin: { x: '100%' }, // RIGHT — reveals sign-in form on the left
    signup: { x: '0%' },   // LEFT  — reveals sign-up form on the right
  };

  const formVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.07, delayChildren: 0.15 },
    },
    exit: { opacity: 0, transition: { duration: 0.2 } },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 16 },
    visible: {
      opacity: 1,
      y: 0,
    },
  };

  function validateEmail(value: string) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  function validatePhone(value: string) {
    if (!value) return true;
    return /^\+?\d{7,15}$/.test(value.replace(/\s+/g, ''));
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 pt-20 pb-8">
      <motion.div
        className="w-full max-w-[900px]"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <Card className="overflow-hidden border-border/50 shadow-sm">
          <div className="grid md:grid-cols-2 min-h-[580px] relative">
            {/* ── Sliding Overlay Panel ── */}
            <motion.div
              className="hidden md:flex absolute top-0 bottom-0 w-1/2 z-10 bg-brand-red flex-col items-center justify-center p-10 text-white"
              animate={isSignUp ? 'signup' : 'signin'}
              variants={overlayVariants}
              transition={{
                type: 'spring',
                stiffness: 300,
                damping: 30,
              }}
              style={{ borderRadius: '0.75rem' }}
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={isSignUp ? 'overlay-signup' : 'overlay-signin'}
                  className="text-center"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.35 }}
                >
                  <Link
                    to="/"
                    aria-label="2TruePrice home"
                    className="inline-block mb-6 rounded-lg bg-white px-4 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    {/* White plate: brand rule for the logo on a coloured field. */}
                    <Logo variant="horizontal" className="h-12 w-auto object-contain" />
                  </Link>

                  <h2
                    className="text-4xl md:text-5xl mb-3 text-white"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    {isSignUp ? 'Welcome Back!' : 'Hello, Friend!'}
                  </h2>
                  <p className="text-white/80 mb-8 text-base leading-relaxed max-w-xs mx-auto">
                    {isSignUp
                      ? 'Already have an account? Sign in and find your dream bike.'
                      : 'Register with your details to start your bike journey with us.'}
                  </p>

                  <Button
                    onClick={switchMode}
                    variant="outline"
                    className="border-2 border-white text-white bg-transparent hover:bg-white hover:text-[var(--primary)] font-bold px-10 text-xl rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    {isSignUp ? 'Sign in' : 'Sign up'}
                  </Button>
                </motion.div>
              </AnimatePresence>
            </motion.div>

            {/* ── Left Column: Sign In Form ── */}
            <CardContent className={`${isSignUp ? 'hidden md:flex' : 'flex'} flex-col justify-center p-8 md:p-10 bg-[var(--card)]`}>
              <motion.div
                key="signin-form"
                variants={formVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
              >
                <motion.h1
                  className="text-4xl mb-1 text-brand-ink"
                  style={{ fontFamily: "var(--font-display)" }}
                  variants={itemVariants}
                >
                  Sign In
                </motion.h1>

                <form onSubmit={handleLogin} className="space-y-4">
                  <AnimatePresence>
                    {error && (
                      <motion.div
                        role="alert"
                        className="bg-destructive/10 border border-destructive/30 text-destructive px-4 py-3 rounded-lg text-sm"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                      >
                        {error}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <motion.div className="space-y-2" variants={itemVariants}>
                    <Label htmlFor="login-email" className="text-brand-ink">Email</Label>
                    <Input
                      id="login-email"
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      disabled={isLoading}
                      className="h-11"
                    />
                  {fieldErrors.email && (
                    <p className="text-sm text-destructive mt-1">{fieldErrors.email}</p>
                  )}
                  </motion.div>

                  <motion.div className="space-y-2" variants={itemVariants}>
                    <Label htmlFor="login-password" className="text-brand-ink">Password</Label>
                    <Input
                      id="login-password"
                      type="password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      disabled={isLoading}
                      className="h-11"
                    />
                  {fieldErrors.password && (
                    <p className="text-sm text-destructive mt-1">{fieldErrors.password}</p>
                  )}
                  </motion.div>

                  <motion.div className="text-right" variants={itemVariants}>
                    <button
                      type="button"
                      onClick={() => setForgotOpen(true)}
                      className="text-sm text-muted-foreground hover:text-brand-red transition-colors"
                    >
                      Forgot password?
                    </button>
                  </motion.div>

                  <motion.div variants={itemVariants} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                    <Button
                      type="submit"
                      className="w-full h-11 text-base font-bold bg-[var(--primary)] hover:bg-[var(--primary)] text-white rounded-lg"
                      disabled={isLoading || isSubmitting}
                      style={{ fontFamily: "var(--font-display)" }}
                    >
                      {isLoading ? 'Signing in...' : 'Sign in'}
                    </Button>
                  </motion.div>
                </form>

                {/* Mobile toggle */}
                <motion.div className="mt-6 text-center md:hidden" variants={itemVariants}>
                  <span className="text-sm text-brand-ink">
                    Don't have an account?{' '}
                  </span>
                  <button
                    type="button"
                    onClick={switchMode}
                    className="text-sm font-bold text-brand-red hover:text-brand-red-deep"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    Sign up
                  </button>
                </motion.div>
              </motion.div>
            </CardContent>

            {/* ── Right Column: Sign Up Form (desktop only) ── */}
            <CardContent className={`${isSignUp ? 'flex' : 'hidden md:flex'} flex-col justify-center p-8 md:p-10 bg-[var(--card)]`}>
              <motion.div
                key="signup-form-right"
                variants={formVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
              >
                <SignUpForm
                  name={name}
                  setName={setName}
                  email={email}
                  setEmail={setEmail}
                  phone={phone}
                  setPhone={setPhone}
                  password={password}
                  setPassword={setPassword}
                  confirmPassword={confirmPassword}
                  setConfirmPassword={setConfirmPassword}
                  error={error}
                  isLoading={isLoading}
                  handleSignup={handleSignup}
                  itemVariants={itemVariants}
                  switchMode={switchMode}
                  fieldErrors={fieldErrors}
                />
              </motion.div>
            </CardContent>
          </div>
        </Card>
      </motion.div>
      <ForgotPasswordDialog open={forgotOpen} onOpenChange={setForgotOpen} initialEmail={email} />
    </div>
  );
}

/* ── Extracted Sign Up Form ── */
interface SignUpFormProps {
  name: string;
  setName: (v: string) => void;
  email: string;
  setEmail: (v: string) => void;
  phone?: string;
  setPhone?: (v: string) => void;
  password: string;
  setPassword: (v: string) => void;
  confirmPassword: string;
  setConfirmPassword: (v: string) => void;
  error: string;
  isLoading: boolean;
  handleSignup: (e: React.FormEvent) => void;
  itemVariants: Variants;
  switchMode: () => void;
  fieldErrors: { [k: string]: string };
}

function SignUpForm({
  name,
  setName,
  email,
  setEmail,
  phone,
  setPhone,
  password,
  setPassword,
  confirmPassword,
  setConfirmPassword,
  error,
  isLoading,
  handleSignup,
  itemVariants,
  switchMode,
  fieldErrors,
}: SignUpFormProps) {
  return (
    <>
      <motion.h1
        className="text-4xl mb-1 text-brand-ink"
        style={{ fontFamily: "var(--font-display)" }}
        variants={itemVariants}
      >
        Create Account
      </motion.h1>

      <form onSubmit={handleSignup} className="space-y-3">
        <AnimatePresence>
          {error && (
            <motion.div
              role="alert"
                        className="bg-destructive/10 border border-destructive/30 text-destructive px-4 py-3 rounded-lg text-sm"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
            >
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        <motion.div className="space-y-1.5" variants={itemVariants}>
          <Label htmlFor="signup-name" className="text-brand-ink">Full Name</Label>
          <Input
            id="signup-name"
            type="text"
            placeholder="John Doe"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            disabled={isLoading}
            className="h-10"
          />
          {fieldErrors.name && (
            <p className="text-sm text-destructive mt-1">{fieldErrors.name}</p>
          )}
        </motion.div>

        <motion.div className="space-y-1.5" variants={itemVariants}>
          <Label htmlFor="signup-email" className="text-brand-ink">Email</Label>
          <Input
            id="signup-email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={isLoading}
            className="h-10"
          />
          {fieldErrors.email && (
            <p className="text-sm text-destructive mt-1">{fieldErrors.email}</p>
          )}
        </motion.div>

        <motion.div className="space-y-1.5" variants={itemVariants}>
          <Label htmlFor="signup-phone" className="text-brand-ink">Phone Number</Label>
          <Input
            id="signup-phone"
            type="tel"
            placeholder="+91 98765 43210"
            value={phone}
            onChange={(e) => setPhone && setPhone(e.target.value)}
            required={false}
            disabled={isLoading}
            className="h-10"
          />
          {fieldErrors.phone && (
            <p className="text-sm text-destructive mt-1">{fieldErrors.phone}</p>
          )}
        </motion.div>

        <motion.div className="space-y-1.5" variants={itemVariants}>
          <Label htmlFor="signup-password" className="text-brand-ink">Password</Label>
          <Input
            id="signup-password"
            type="password"
            placeholder="At least 8 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            disabled={isLoading}
            className="h-10"
          />
        </motion.div>

        <motion.div className="space-y-1.5" variants={itemVariants}>
          <Label htmlFor="signup-confirm" className="text-brand-ink">Confirm Password</Label>
          <Input
            id="signup-confirm"
            type="password"
            placeholder="Confirm your password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            disabled={isLoading}
            className="h-10"
          />
        </motion.div>

        {fieldErrors.password && (
          <p className="text-sm text-destructive mt-1">{fieldErrors.password}</p>
        )}
        {fieldErrors.confirmPassword && (
          <p className="text-sm text-destructive mt-1">{fieldErrors.confirmPassword}</p>
        )}

        <motion.div variants={itemVariants} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
          <Button
            type="submit"
            className="w-full h-11 text-base font-bold bg-[var(--primary)] hover:bg-[var(--primary)] text-white rounded-lg mt-1"
            disabled={isLoading}
            style={{ fontFamily: "var(--font-display)" }}
          >
            {isLoading ? 'Creating account...' : 'Create account'}
          </Button>
        </motion.div>
      </form>

      {(
        <motion.div className="mt-5 text-center md:hidden" variants={itemVariants}>
          <span className="text-sm text-muted-foreground">
            Already have an account?{' '}
          </span>
          <button
            type="button"
            onClick={switchMode}
            className="text-sm font-bold text-brand-red hover:text-brand-red-deep"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Sign in
          </button>
        </motion.div>
      )}
    </>
  );
}
