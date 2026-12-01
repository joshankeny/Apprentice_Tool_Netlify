import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { CreateUserForm } from "./create-user-form";

export default async function NewUserPage() {
  await requireAdmin();

  return (
    <div className="grid admin-tool-page">
      <div>
        <Link className="admin-back" href="/admin/users">Back to Users</Link>
        <h1>Create User</h1>
        <p className="muted">Use the apprentice’s work email to create a learner account.</p>
      </div>
      <CreateUserForm />
    </div>
  );
}
