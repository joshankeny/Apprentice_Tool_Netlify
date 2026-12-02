import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { FamilyForm, type Family, type FamilyTool } from "./family-form";

async function loadTools(supabase: Awaited<ReturnType<typeof requireAdmin>>["supabase"]) {
  const tools: FamilyTool[] = [];
  const pageSize = 500;
  let after: string | undefined;

  while (true) {
    const query = supabase.from("tools").select("id,formal_name,family_id,status").order("id").limit(pageSize);
    const { data, error } = await (after ? query.gt("id", after) : query);
    if (error) return null;
    if (!data.length) break;
    tools.push(...data);
    after = data[data.length - 1].id;
  }

  return tools.sort((a, b) => a.formal_name.localeCompare(b.formal_name));
}

export default async function ToolFamiliesPage({ searchParams }: {
  searchParams: Promise<{ edit?: string; saved?: string }>;
}) {
  const { supabase } = await requireAdmin();
  const { edit, saved } = await searchParams;
  if (edit && edit !== "new" && !z.uuid().safeParse(edit).success) notFound();

  const { data, error } = await supabase.from("tool_families").select("id,name,active,updated_at").order("name");
  if (error) return <p className="warning" role="alert">Tool families could not be loaded. Refresh to try again.</p>;
  const families: Family[] = data;

  if (edit) {
    const family = families.find((item) => item.id === edit);
    if (!family && edit !== "new") notFound();
    const tools = await loadTools(supabase);

    return (
      <div className="grid">
        <Link className="admin-back" href="/admin/tool-families">Back to Tool Families</Link>
        <h1>{family ? "Edit Tool Family" : "Add Tool Family"}</h1>
        {tools
          ? <FamilyForm key={edit} family={family} families={families} tools={tools} />
          : <p className="warning" role="alert">The tool list could not be loaded. Refresh to try again.</p>}
      </div>
    );
  }

  return (
    <div className="grid">
      <div className="admin-heading">
        <div>
          <Link className="admin-back" href="/admin">Back to Admin</Link>
          <h1>Tool Families</h1>
        </div>
        <Link className="button" href="/admin/tool-families?edit=new">Add Tool Family</Link>
      </div>
      {saved === "1" && <p className="admin-save-status" role="status">Tool family saved.</p>}
      {families.length ? (
        <div className="card admin-table-wrap">
          <table className="table">
            <thead><tr><th scope="col">Family</th><th scope="col">Status</th><th scope="col">Actions</th></tr></thead>
            <tbody>
              {families.map((family) => (
                <tr key={family.id}>
                  <th scope="row">{family.name}</th>
                  <td>{family.active ? "Active" : "Inactive"}</td>
                  <td>
                    <Link className="button secondary" href={`/admin/tool-families?edit=${family.id}`} aria-label={`Edit ${family.name}`}>Edit</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="muted">There are no tool families yet.</p>}
    </div>
  );
}
