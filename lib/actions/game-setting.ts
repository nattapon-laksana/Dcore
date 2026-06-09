"use server";
import { requireAdmin } from "@/lib/actions/_guard";
import { revalidatePath } from "next/cache";

export async function createGameSetting(formData: FormData) {
  const { adminClient } = await requireAdmin();

  const name = formData.get("name") as string;
  const slug = formData.get("slug") as string;
  const category_id = formData.get("category_id") as string | null;

  const { data: game, error } = await adminClient
    .from("games")
    .insert({ name, slug, category_id: category_id || null })
    .select()
    .single();

  if (error) return { error: error.message };

  const logo = formData.get("logo") as File | null;
  if (logo && logo.size > 0) {
    const { error: logoErr } = await adminClient.storage
      .from("game-images")
      .upload(`logos/${game.id}.webp`, logo, { upsert: true, contentType: logo.type });
    if (!logoErr) {
      const { data: urlData } = adminClient.storage.from("game-images").getPublicUrl(`logos/${game.id}.webp`);
      await adminClient.from("games").update({ logo_url: urlData.publicUrl }).eq("id", game.id);
    }
  }

  const banner = formData.get("banner") as File | null;
  if (banner && banner.size > 0) {
    const { error: bannerErr } = await adminClient.storage
      .from("game-images")
      .upload(`banners/${game.id}.webp`, banner, { upsert: true, contentType: banner.type });
    if (!bannerErr) {
      const { data: urlData } = adminClient.storage.from("game-images").getPublicUrl(`banners/${game.id}.webp`);
      await adminClient.from("games").update({ banner_url: urlData.publicUrl }).eq("id", game.id);
    }
  }

  revalidatePath("/game-setting/game");
  return { success: true };
}

export async function updateGameSetting(id: string, formData: FormData) {
  const { adminClient } = await requireAdmin();

  const name = formData.get("name") as string;
  const slug = formData.get("slug") as string;
  const category_id = formData.get("category_id") as string | null;

  const { error } = await adminClient
    .from("games")
    .update({ name, slug, category_id: category_id || null })
    .eq("id", id);

  if (error) return { error: error.message };

  const logo = formData.get("logo") as File | null;
  if (logo && logo.size > 0) {
    const { error: logoErr } = await adminClient.storage
      .from("game-images")
      .upload(`logos/${id}.webp`, logo, { upsert: true, contentType: logo.type });
    if (!logoErr) {
      const { data: urlData } = adminClient.storage.from("game-images").getPublicUrl(`logos/${id}.webp`);
      await adminClient.from("games").update({ logo_url: urlData.publicUrl }).eq("id", id);
    }
  }

  const banner = formData.get("banner") as File | null;
  if (banner && banner.size > 0) {
    const { error: bannerErr } = await adminClient.storage
      .from("game-images")
      .upload(`banners/${id}.webp`, banner, { upsert: true, contentType: banner.type });
    if (!bannerErr) {
      const { data: urlData } = adminClient.storage.from("game-images").getPublicUrl(`banners/${id}.webp`);
      await adminClient.from("games").update({ banner_url: urlData.publicUrl }).eq("id", id);
    }
  }

  revalidatePath("/game-setting/game");
  return { success: true };
}

export async function deleteGameSetting(id: string) {
  const { adminClient } = await requireAdmin();

  const { count } = await adminClient
    .from("listings")
    .select("*", { count: "exact", head: true })
    .eq("game_id", id);

  if (count && count > 0) return { error: `Cannot delete: game has ${count} listing(s)` };

  const { error } = await adminClient.from("games").delete().eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/game-setting/game");
  return { success: true };
}
