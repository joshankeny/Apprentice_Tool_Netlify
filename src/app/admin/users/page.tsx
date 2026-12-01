import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { UserDirectory, type TrainingUser } from "./user-directory";

export default async function UsersPage() {
  const { supabase, userId } = await requireAdmin();
  const { data, error } = await supabase.rpc("admin_list_training_users");
  const users = (data ?? []) as TrainingUser[];

  return (
    <div className="grid">
      <div className="admin-heading">
        <div>
          <Link className="admin-back" href="/admin">Back to Admin</Link>
          <h1>Users</h1>
          <p className="muted">
            Set a user to Inactive to revoke access and keep their training history. Deleting a user permanently removes their account and training records.
          </p>
        </div>
        <Link className="button" href="/admin/users/new">Create User</Link>
      </div>
      {error ? (
        <p className="warning" role="alert">Users could not be loaded. Refresh to try again.</p>
      ) : (
        <UserDirectory users={users} currentUserId={userId} />
      )}
    </div>
  );
}
