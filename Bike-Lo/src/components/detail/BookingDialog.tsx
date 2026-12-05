import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface BookingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  summary: string;
  defaultName?: string;
  defaultPhone?: string;
  /** Resolves with the server message once the lead is accepted (202). */
  submit: (lead: { name: string; phone: string; message: string | null }) => Promise<{ message: string }>;
}

/**
 * Validates, closes immediately, then reports the outcome as a toast so the
 * visitor never waits on the email.
 */
export function BookingDialog({ open, onOpenChange, title, summary, defaultName = "", defaultPhone = "", submit }: BookingDialogProps) {
  const [name, setName] = useState(defaultName);
  const [phone, setPhone] = useState(defaultPhone);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    const p = phone.trim();
    if (!n || n.length > 100) return setError("Enter your name (up to 100 characters).");
    if (p.length < 7 || p.length > 20) return setError("Enter a phone number with 7 to 20 characters.");
    setError(null);
    onOpenChange(false);
    submit({ name: n, phone: p, message: message.trim() || null }).then(
      (r) => toast.success(r.message || "Thanks, our team will contact you shortly."),
      (err) => toast.error(err instanceof Error ? err.message : "Could not send your request. Try again."),
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={title}>
      <form onSubmit={onSubmit} className="space-y-4">
        <p className="text-sm text-ink-muted">{summary}</p>
        {error && (
          <div role="alert" className="text-sm text-destructive">
            {error}
          </div>
        )}
        <div className="space-y-2">
          <Label htmlFor="lead-name">Name</Label>
          <Input id="lead-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="lead-phone">Phone</Label>
          <Input id="lead-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="lead-message">Message (optional)</Label>
          <textarea
            id="lead-message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={1000}
            rows={3}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red"
          />
        </div>
        <Button type="submit" className="w-full">
          Send request
        </Button>
      </form>
    </Dialog>
  );
}
