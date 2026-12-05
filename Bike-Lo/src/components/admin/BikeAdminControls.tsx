import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/use-auth";
import { deleteBike } from "@/services/bikeService";
import type { BikeResponse } from "@/types/api";
import { BikeEditSheet } from "./BikeEditSheet";

/** Edit and Delete for admins. Renders nothing for everyone else. */
export function BikeAdminControls({ bike, onChange }: { bike: BikeResponse; onChange: (b: BikeResponse) => void }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (user?.role !== "admin") return null;

  const remove = async () => {
    setDeleting(true);
    try {
      await deleteBike(bike.id);
      toast.success("Bike deleted.");
      navigate("/buy");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete the bike.");
      setDeleting(false);
      setConfirming(false);
    }
  };

  return (
    <>
      <div className="flex gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => setEditing(true)}>
          Edit
        </Button>
        <Button type="button" variant="outline" size="sm" className="text-brand-red-deep" onClick={() => setConfirming(true)}>
          Delete
        </Button>
      </div>
      <BikeEditSheet bike={bike} open={editing} onOpenChange={setEditing} onChange={onChange} />
      <Dialog open={confirming} onOpenChange={setConfirming} title="Delete this bike?">
        <p className="mb-4 text-sm text-ink-muted">
          {bike.year} {bike.make} {bike.model_name} and all its photos will be removed. This cannot be undone.
        </p>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => setConfirming(false)}>
            Keep bike
          </Button>
          <Button type="button" variant="destructive" disabled={deleting} onClick={() => void remove()}>
            {deleting ? "Deleting..." : "Delete bike"}
          </Button>
        </div>
      </Dialog>
    </>
  );
}
