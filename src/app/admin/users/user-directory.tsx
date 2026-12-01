"use client";

import { useState } from "react";
import { UserControls } from "./user-controls";

export type TrainingUser = {
  id: string;
  display_name: string;
  email: string | null;
  role: string;
  active: boolean;
  has_training_history: boolean;
};

export function UserDirectory({ users, currentUserId }: { users: TrainingUser[]; currentUserId: string }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const query = search.trim().toLowerCase();
  const visibleUsers = users.filter((user) =>
    (!status || user.active === (status === "active")) &&
    [user.display_name, user.email ?? ""].some((value) => value.toLowerCase().includes(query))
  );

  return (
    <section className="card grid" aria-label="User accounts">
      <div className="grid admin-filters">
        <label>
          Search users
          <input
            type="search"
            placeholder="Name or email"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <label>
          Filter by status
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </label>
      </div>
      <p className="muted admin-count" aria-live="polite">{visibleUsers.length} of {users.length} users</p>
      {visibleUsers.length ? (
        <div className="admin-table-wrap">
          <table className="table admin-tool-table">
            <thead>
              <tr><th scope="col">User</th><th scope="col">Role</th><th scope="col">Account settings</th></tr>
            </thead>
            <tbody>
              {visibleUsers.map((user) => (
                <tr key={user.id}>
                  <th scope="row">
                    {user.display_name}{user.id === currentUserId && " (you)"}
                    <span className="muted admin-common-name">{user.email ?? "No email"}</span>
                  </th>
                  <td className="admin-status">{user.role}</td>
                  <td><UserControls user={user} isCurrentUser={user.id === currentUserId} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="muted admin-count">{users.length ? "No users match these filters." : "No users found."}</p>
      )}
    </section>
  );
}
