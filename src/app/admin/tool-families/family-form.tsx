"use client";

import Link from "next/link";
import { startTransition, useActionState, useState, type FormEvent } from "react";
import { saveToolFamily } from "./actions";

export type Family = { id: string; name: string; active: boolean; updated_at: string };
export type FamilyTool = { id: string; formal_name: string; family_id: string | null; status: string };

export function FamilyForm({ family, families, tools }: {
  family?: Family;
  families: Family[];
  tools: FamilyTool[];
}) {
  const [error, save, pending] = useActionState(
    saveToolFamily.bind(null, family?.id ?? null, family?.updated_at ?? null), ""
  );
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(() => new Set(
    tools.filter((tool) => tool.family_id === family?.id).map((tool) => tool.id)
  ));

  const familyNames = new Map(families.map(({ id, name }) => [id, name]));
  const currentFamily = (tool: FamilyTool) => tool.family_id ? familyNames.get(tool.family_id) ?? "Family unavailable" : "Unassigned";
  const search = query.trim().toLowerCase();
  const visibleTools = tools.filter((tool) =>
    tool.formal_name.toLowerCase().includes(search) || currentFamily(tool).toLowerCase().includes(search)
  );

  function toggleTool(id: string, checked: boolean) {
    setSelected((previous) => {
      const next = new Set(previous);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    const assignments = tools.filter((tool) => selected.has(tool.id) || tool.family_id === family?.id)
      .map((tool) => ({ tool_id: tool.id, family_id: tool.family_id, selected: selected.has(tool.id) }));
    form.set("assignments", JSON.stringify(assignments));
    startTransition(() => save(form));
  }

  return (
    <form className="card grid admin-tool-page" onSubmit={submit}>
      <label>Family name<input name="name" defaultValue={family?.name} maxLength={200} required disabled={pending} /></label>
      <p className="muted">
        Selecting a tool moves it from its current family. Clearing a tool already in this family leaves it unassigned.
      </p>
      <label>
        Search tools
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tool name or current family" />
      </label>
      <p className="muted admin-count" aria-live="polite">{selected.size} selected</p>
      <fieldset className="grid admin-tool-options" disabled={pending}>
        <legend>Tools in this family</legend>
        {visibleTools.map((tool) => (
          <label className="toggle-row" key={tool.id}>
            <input type="checkbox" checked={selected.has(tool.id)} onChange={(event) => toggleTool(tool.id, event.target.checked)} />
            <span>
              {tool.formal_name}
              <small className="muted admin-common-name">
                {currentFamily(tool)}{tool.status === "published" ? "" : ` · ${tool.status}`}
              </small>
            </span>
          </label>
        ))}
        {!visibleTools.length && <p className="muted">{tools.length ? "No tools match your search." : "There are no tools in the catalog yet."}</p>}
      </fieldset>
      {error && <p className="warning" role="alert">{error}</p>}
      <div className="admin-actions">
        <button type="submit" className="button" disabled={pending}>{pending ? "Saving…" : "Save Family"}</button>
        <Link className="button secondary" href="/admin/tool-families">Cancel</Link>
      </div>
    </form>
  );
}
