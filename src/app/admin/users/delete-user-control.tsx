"use client";

import { useActionState, useId, useRef } from "react";
import { deleteTrainingUser } from "./actions";
import type { TrainingUser } from "./user-directory";

function DeleteUserDialog({ user, disabled }: { user: TrainingUser; disabled: boolean }) {
  const [state, dispatch, pending] = useActionState(
    deleteTrainingUser.bind(null, user.id, user.email), null
  );
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const hasHistory = user.has_training_history || state?.kind === "history_changed";

  return (
    <div className="admin-actions">
      <button className="button secondary" type="button" disabled={disabled || pending} onClick={() => dialog.current?.showModal()}>
        Delete User
      </button>
      <dialog
        className="card admin-dialog"
        ref={dialog}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onCancel={(event) => { if (pending) event.preventDefault(); }}
      >
        <form className="grid" action={dispatch}>
          <input type="hidden" name="confirm_history" value={String(hasHistory)} />
          <h2 id={titleId}>Delete {user.display_name}?</h2>
          <p id={descriptionId}>
            {user.email && <><strong>{user.email}</strong><br /></>}
            {hasHistory
              ? "This user has training history. Deleting the account permanently removes their training records and progress."
              : "This permanently deletes the account."}
          </p>
          {state?.kind === "history_changed" && (
            <p className="warning" role="alert">Training activity was added. Review the updated warning before confirming deletion.</p>
          )}
          {state?.kind === "error" && <p className="warning" role="alert">{state.message}</p>}
          <div className="admin-actions">
            <button className="button secondary" type="button" disabled={pending} onClick={() => dialog.current?.close()}>
              Cancel
            </button>
            <button className="button danger-button" type="submit" disabled={pending}>
              {pending ? "Deleting…" : "Permanently Delete"}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}

export function DeleteUserControl({ user, disabled }: { user: TrainingUser; disabled: boolean }) {
  return <DeleteUserDialog key={user.email ?? ""} user={user} disabled={disabled} />;
}
