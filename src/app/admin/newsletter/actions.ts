"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "../../../lib/supabase";
import { serviceUuid } from "../../../lib/service";

export async function revokeNewsletter(id: string) {
  const { db } = await requireAdmin();
  if (!serviceUuid.test(id)) return { error: "Iscrizione non valida." };
  const { error } = await db.rpc("swm_newsletter_revoke", { subscription_id: id });
  if (error) return { error: "Revoca non riuscita. Riprova." };
  revalidatePath("/admin/newsletter");
  return { success: "Consenso revocato." };
}
