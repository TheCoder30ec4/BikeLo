import { useState, useRef, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { verifyOtpApi, resendOtpApi } from '@/services/authService';

const RESEND_COOLDOWN_SECONDS = 60;

export default function VerifyOTP() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const email = params.get('email') ?? '';
  const [digits, setDigits] = useState<string[]>(new Array(6).fill(''));
  const inputsRef = useRef<HTMLInputElement[]>([]);
  const [error, setError] = useState('');
  const [resendTimer, setResendTimer] = useState<number>(RESEND_COOLDOWN_SECONDS);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);

  // The signup just sent a code, so the cooldown starts running on mount.
  // One interval for the whole cooldown; cleared when it ends or on unmount.
  const cooldownActive = resendTimer > 0;
  useEffect(() => {
    if (!cooldownActive) return;
    const t = setInterval(() => setResendTimer((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldownActive]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const code = digits.join('');
    if (code.length !== 6) {
      setError('Enter the 6-digit code.');
      return;
    }
    setIsVerifying(true);
    try {
      await verifyOtpApi(email, code);
      toast.success('Email verified. Sign in to continue.');
      navigate('/login', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not verify the code.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    setError('');
    setIsResending(true);
    try {
      await resendOtpApi(email);
      toast.success('We sent you a new code.');
      setResendTimer(RESEND_COOLDOWN_SECONDS);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not resend the code.');
    } finally {
      setIsResending(false);
    }
  };

  if (!email) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="p-8 bg-card rounded-lg">
          No email provided. <Link to="/signup" className="font-bold underline">Go back to sign up</Link>.
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-16">
      <motion.div className="w-full max-w-md" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="bg-card border border-border rounded-xl p-6 sm:p-8 shadow-sm">
          <h1 className="text-4xl mb-2" style={{ fontFamily: "var(--font-display)" }}>Verify your email</h1>
          <p className="text-sm text-ink-muted mb-2">Enter the 6-digit code sent to {email}</p>
          {error && <div role="alert" className="text-sm text-destructive mb-2">{error}</div>}
          <form onSubmit={handleVerify} className="space-y-4">
            <div className="flex gap-2 justify-center">
              {digits.map((d, i) => (
                <input
                  key={i}
                  ref={(el) => {
                    if (el) {
                      inputsRef.current[i] = el;
                    }
                  }}
                  aria-label={`Digit ${i + 1} of 6`}
                  autoComplete={i === 0 ? 'one-time-code' : 'off'}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={1}
                  className="w-12 h-12 text-center rounded-md border border-input bg-background px-2 py-2 text-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red"
                  value={d}
                  onChange={(e) => {
                    const v = e.target.value.replace(/\D/g, '').slice(0, 1);
                    const next = [...digits];
                    next[i] = v;
                    setDigits(next);
                    if (v && i < 5) {
                      inputsRef.current[i + 1]?.focus();
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Backspace') {
                      if (digits[i]) {
                        const next = [...digits];
                        next[i] = '';
                        setDigits(next);
                      } else if (i > 0) {
                        inputsRef.current[i - 1]?.focus();
                        const next = [...digits];
                        next[i - 1] = '';
                        setDigits(next);
                      }
                    } else if (e.key === 'ArrowLeft' && i > 0) {
                      inputsRef.current[i - 1]?.focus();
                    } else if (e.key === 'ArrowRight' && i < 5) {
                      inputsRef.current[i + 1]?.focus();
                    }
                  }}
                  onPaste={(e) => {
                    const paste = e.clipboardData.getData('Text').replace(/\D/g, '').slice(0, 6);
                    if (paste.length) {
                      const next = new Array(6).fill('');
                      for (let j = 0; j < paste.length; j++) next[j] = paste[j];
                      setDigits(next);
                      const focusIndex = Math.min(paste.length, 5);
                      inputsRef.current[focusIndex]?.focus();
                      e.preventDefault();
                    }
                  }}
                />
              ))}
            </div>
            <div className="flex gap-3 items-center">
              <Button type="submit" className="flex-1" style={{ fontFamily: "var(--font-display)" }} disabled={isVerifying}>
                {isVerifying ? 'Verifying...' : 'Verify'}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={handleResend}
                disabled={resendTimer > 0 || isResending}
                style={{ fontFamily: "var(--font-display)" }}
              >
                {resendTimer > 0 ? `Resend (${resendTimer}s)` : isResending ? 'Sending...' : 'Resend'}
              </Button>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
}

