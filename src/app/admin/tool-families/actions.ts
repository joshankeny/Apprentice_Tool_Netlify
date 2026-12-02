"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";

const familyFields = z.object({
  id: z.uuid().nullable(),
  version: z.iso.datetime({ offset: true }).nullable(),
  name: z.string().trim().min(1).max(200),
  assignments: z.array(z.object({
    tool_id: z.uuid(),
    family_id: z.uuid().nullable(),
    selected: z.boolean()
  }))
});

export async function saveToolFamily(
  id: string | null,
  version: string | null,
  _previous: string,
  form: FormData
) {
  const { supabase } = await requireAdmin();
  let assignments: unknown;
  try {
    assignments = JSON.parse(String(form.get("assignments") ?? ""));
  } catch {
    return "Check the selected tools and try again.";
  }

  const parsed = familyFields.safeParse({ id, version, name: form.get("name"), assignments });
  if (!parsed.success) return "Enter a family name and check the selected tools.";

  const { data, error } = await supabase.rpc("admin_save_tool_family", {
    p_id: parsed.data.id,
    p_version: parsed.data.version,
    p_name: parsed.data.name,
    p_assignments: parsed.data.assignments
  });

  if (error?.code === "23505") return "A tool family with that name already exists.";
  if (error?.code === "40001") return error.message;
  if (error || !data) {
    console.error("Could not save tool family", error);
    return "The app could not confirm the save. Check the tool family list before trying again.";
  }

  revalidatePath("/admin/tools");
  revalidatePath("/admin/tool-families");
  redirect("/admin/tool-families?saved=1");
}
