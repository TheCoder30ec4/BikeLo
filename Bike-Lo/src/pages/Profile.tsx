import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/use-auth';
import { deleteMyAccountApi, meApi } from '@/services/authService';
import type { UserResponse } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog } from '@/components/ui/dialog';
import { LogOut, User, Mail, Shield, Phone } from 'lucide-react';

export default function Profile() {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!isAuthenticated || !user) {
      Promise.resolve().then(() => setLoading(false));
      return;
    }
    let cancelled = false;
    Promise.resolve().then(() => setLoading(true));
    Promise.resolve().then(() => setError(null));
    meApi()
      .then((data) => {
        if (!cancelled) setProfile(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load profile');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [isAuthenticated, user, user?.id]);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const closeConfirm = (open: boolean) => {
    if (deleting) return;
    setConfirmOpen(open);
    if (!open) setConfirmText('');
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      await deleteMyAccountApi();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete your account.');
      setDeleting(false);
      return;
    }
    await logout();
    toast.success('Your account has been deleted.');
    navigate('/');
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-16">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Please log in to view your profile</h1>
          <Button
            onClick={() => navigate('/login')}
            style={{ fontFamily: "var(--font-display)" }}
          >
            Go to Login
          </Button>
        </div>
      </div>
    );
  }

  const name = profile?.name ?? user.name;
  const email = profile?.email ?? user.email;
  const phone = profile?.phone ?? user.phone;
  const status = profile?.status ?? user.status ?? 'Unknown';
  const role = profile?.role ?? user.role;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-16 pt-24">
        <p className="text-muted-foreground">Loading profile...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4 py-16 pt-24 gap-4">
        <p className="text-destructive">{error}</p>
        <Button variant="outline" onClick={() => navigate('/')}>Go home</Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen px-4 py-16 pt-24">
      <div className="container mx-auto max-w-4xl">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 
            className="text-4xl font-bold mb-2"
            style={{ fontFamily: "var(--font-display)" }}
          >
            My Profile
          </h1>
          <p className="text-ink-muted">
            Manage your account information
          </p>
        </div>

        {/* Profile Card */}
        <div className="bg-card border border-border rounded-xl p-6 sm:p-8 shadow-sm">
          {/* Profile Header */}
          <div className="flex flex-wrap items-center gap-6 mb-8 pb-8 border-b border-border">
            <div className="w-20 h-20 rounded-full bg-brand-red flex items-center justify-center">
              <User className="w-10 h-10 text-white" />
            </div>
            <div className="flex-1">
              <h2 
                className="text-2xl font-bold mb-1"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {name}
              </h2>
              <p className="text-ink-muted flex items-center gap-2">
                <Mail className="w-4 h-4" />
                {email}
              </p>
              {phone && (
                <p className="text-ink-muted flex items-center gap-2 mt-2">
                  <Phone className="w-4 h-4" aria-hidden="true" />
                  {phone}
                </p>
              )}
            </div>
            <Button
              variant="outline"
              onClick={handleLogout}
              className="flex items-center gap-2"
              style={{ fontFamily: "var(--font-display)" }}
            >
              <LogOut className="w-4 h-4" />
              Logout
            </Button>
          </div>

          {/* Profile Information */}
          <div className="space-y-6">
            <div>
              <h3 
                className="text-xl font-bold mb-4"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Account Information
              </h3>
              
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-ink-muted" />
                    <Input
                      id="name"
                      type="text"
                      value={name}
                      readOnly
                      className="pl-10 bg-muted"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-ink-muted" />
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      readOnly
                      className="pl-10 bg-muted"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Account Status */}
            <div className="pt-6 border-t border-border">
              <div className="flex items-center gap-3 p-4 bg-surface-2 border border-line rounded-lg">
                <Shield className="w-5 h-5 text-brand-ink" />
                <div>
                  <p className="font-semibold text-brand-ink">
                    Account Status
                  </p>
                  <p className="text-sm text-brand-ink">
                    {status}
                  </p>
                  {role && (
                    <p className="text-sm text-ink-muted mt-1">
                      Role: {role}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="pt-6 border-t border-border">
              <h3 
                className="text-xl font-bold mb-4"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Quick Actions
              </h3>
              <div className="grid gap-4 md:grid-cols-2">
                <Button
                  variant="outline"
                  className="justify-start h-auto py-4"
                  onClick={() => navigate('/sell')}
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  <div className="text-left">
                    <div className="font-bold">Sell Your Bike</div>
                    <div className="text-sm text-ink-muted">
                      List your bike for sale
                    </div>
                  </div>
                </Button>
                <Button
                  variant="outline"
                  className="justify-start h-auto py-4"
                  onClick={() => navigate('/bikes')}
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  <div className="text-left">
                    <div className="font-bold">Browse Bikes</div>
                    <div className="text-sm text-ink-muted">
                      Explore our collection
                    </div>
                  </div>
                </Button>
              </div>
            </div>

            {/* Danger Zone */}
            <section id="danger-zone" aria-labelledby="danger-zone-title" className="scroll-mt-24 pt-6 border-t border-border">
              <div className="rounded-lg border-2 border-brand-red p-5">
                <h3 id="danger-zone-title" className="text-xl font-bold text-brand-red-deep mb-2" style={{ fontFamily: "var(--font-display)" }}>
                  Danger Zone
                </h3>
                <p className="text-sm text-brand-charcoal mb-4">
                  Deleting your account is permanent and cannot be undone. Read the{' '}
                  <Link to="/account-deletion" className="font-medium underline underline-offset-4 hover:text-brand-red focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red">
                    account deletion policy
                  </Link>{' '}
                  to see what is removed and what we may retain.
                </p>
                <Button className="bg-brand-red text-white hover:bg-brand-red-deep" onClick={() => setConfirmOpen(true)}>
                  Delete account
                </Button>
              </div>
            </section>
          </div>
        </div>
      </div>
      <Dialog open={confirmOpen} onOpenChange={closeConfirm} title="Delete your account?">
        <p className="text-sm text-ink-muted">
          This permanently deletes your profile, login and active listings. This cannot be undone. Type{' '}
          <span className="font-bold text-brand-ink">DELETE</span> to confirm.
        </p>
        <Label htmlFor="confirm-delete" className="mt-4 block">
          Type DELETE to confirm
        </Label>
        <Input
          id="confirm-delete"
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          autoComplete="off"
          className="mt-2"
        />
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={() => closeConfirm(false)} disabled={deleting}>
            Cancel
          </Button>
          <Button
            className="bg-brand-red text-white hover:bg-brand-red-deep"
            disabled={confirmText !== 'DELETE' || deleting}
            onClick={handleDeleteAccount}
          >
            {deleting ? 'Deleting...' : 'Delete my account'}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
