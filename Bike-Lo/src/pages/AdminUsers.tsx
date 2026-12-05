import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { deleteUserApi, listUsersApi, setUserStatusApi, updateUserRoleApi } from "@/services/authService";
import type { UserResponse } from "@/types/api";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog } from "@/components/ui/dialog";

const errorText = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);

export default function AdminUsers() {
  const navigate = useNavigate();
  const { user: me } = useAuth();
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [toDelete, setToDelete] = useState<UserResponse | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    listUsersApi(ctrl.signal)
      .then(setUsers)
      .catch((err) => {
        if (ctrl.signal.aborted) return;
        setError(errorText(err, "Could not load users."));
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });
    return () => ctrl.abort();
  }, []);

  const replace = (updated: UserResponse) =>
    setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));

  const handleRoleChange = async (userId: number, newRole: "user" | "admin") => {
    try {
      replace(await updateUserRoleApi(userId, { role: newRole }));
    } catch (err) {
      toast.error(errorText(err, "Could not update the role."));
    }
  };

  const handleStatus = async (u: UserResponse) => {
    const next = u.status === "active" ? "inactive" : "active";
    setBusyId(u.id);
    try {
      replace(await setUserStatusApi(u.id, next));
      toast.success(next === "inactive" ? `Access removed for ${u.name}` : `Access restored for ${u.name}`);
    } catch (err) {
      toast.error(errorText(err, "Could not change access."));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async () => {
    if (!toDelete) return;
    const target = toDelete;
    setBusyId(target.id);
    try {
      await deleteUserApi(target.id);
      setUsers((prev) => prev.filter((u) => u.id !== target.id));
      toast.success(`${target.name} was deleted`);
      setToDelete(null);
    } catch (err) {
      toast.error(errorText(err, "Could not delete the user."));
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <div role="status" className="p-8 pt-24 text-ink-muted">Loading users...</div>;
  if (error) return <div role="alert" className="p-8 pt-24 text-destructive">{error}</div>;

  return (
    <div className="min-h-screen px-4 py-12 pt-24">
      <div className="container mx-auto max-w-4xl">
        <div className="flex items-center gap-4 mb-6">
          <Button variant="outline" onClick={() => navigate("/admin")}>
            Back to Admin
          </Button>
          <h1 className="text-4xl text-brand-ink">User management</h1>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>All users</CardTitle>
          </CardHeader>
          <CardContent>
            {users.length === 0 ? <p className="text-ink-muted">No users have registered yet.</p> : <ul className="space-y-3">
              {users.map((u) => {
                const isMe = !!me && me.email.toLowerCase() === u.email.toLowerCase();
                const inactive = u.status !== "active";
                const busy = busyId === u.id;
                return (
                  <li
                    key={u.id}
                    data-testid="user-row"
                    className={`flex flex-wrap items-center justify-between gap-2 py-2 border-b border-border last:border-0 ${inactive ? "opacity-70" : ""}`}
                  >
                    <div>
                      <span className="font-medium">{u.name}</span>
                      <span className="text-ink-muted ml-2">({u.email})</span>
                      <span className="ml-2 text-sm text-muted-foreground">{u.phone}</span>
                      <Badge variant="secondary" className="ml-2">
                        {u.role}
                      </Badge>
                      {inactive && (
                        <Badge variant="outline" className="ml-2 border-brand-red text-brand-red">
                          No access
                        </Badge>
                      )}
                      {isMe && <span className="ml-2 text-sm text-ink-muted">(you)</span>}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        aria-pressed={u.role === "admin"} variant={u.role === "admin" ? "default" : "outline"}
                        onClick={() => handleRoleChange(u.id, "admin")}
                        disabled={isMe}
                      >
                        Admin
                      </Button>
                      <Button
                        size="sm"
                        aria-pressed={u.role === "user"} variant={u.role === "user" ? "default" : "outline"}
                        onClick={() => handleRoleChange(u.id, "user")}
                        disabled={isMe}
                      >
                        User
                      </Button>
                      {!isMe && (
                        <>
                          <Button size="sm" variant="outline" disabled={busy} onClick={() => handleStatus(u)}>
                            {inactive ? "Restore access" : "Remove access"}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-brand-red text-brand-red hover:bg-brand-red hover:text-white"
                            disabled={busy}
                            onClick={() => setToDelete(u)}
                          >
                            Delete
                          </Button>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>}
          </CardContent>
        </Card>
      </div>
      <Dialog open={!!toDelete} onOpenChange={(open) => !open && setToDelete(null)} title="Delete user?">
        <p className="text-sm text-ink-muted">
          This permanently deletes <span className="font-medium text-brand-ink">{toDelete?.name}</span> ({toDelete?.email})
          and all of their sell submissions and documents. This cannot be undone. To block them without deleting,
          use Remove access instead.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setToDelete(null)}>
            Cancel
          </Button>
          <Button
            className="bg-brand-red text-white hover:bg-brand-red/90"
            disabled={busyId === toDelete?.id}
            onClick={handleDelete}
          >
            Delete user
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
