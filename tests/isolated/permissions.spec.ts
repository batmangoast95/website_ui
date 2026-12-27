import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

const url = process.env.VITE_SUPABASE_URL!;
if (!["http://127.0.0.1:54321", "http://localhost:54321"].includes(url)) {
  throw new Error("Permission tests require an isolated local Supabase instance.");
}
const anonKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY!;
const service = createClient(url, process.env.NOIR_TEST_SERVICE_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false }
});
const makeClient = () => createClient(url, anonKey, {
  auth: { persistSession: false, autoRefreshToken: false }
});

test("database enforces public, member and admin boundaries", async () => {
  const password = "NOIR-permission-test-275!";
  const { data: member, error: memberError } = await service.auth.admin.createUser({
    email: "permission-member@example.com", password, email_confirm: true
  });
  expect(memberError).toBeNull();
  const { data: other, error: otherError } = await service.auth.admin.createUser({
    email: "permission-other@example.com", password, email_confirm: true
  });
  expect(otherError).toBeNull();
  const { data: draft, error: draftError } = await service.from("listings")
    .insert({ title: "Private permission draft", slug: "private-permission-draft" }).select().single();
  expect(draftError).toBeNull();
  const { error: notificationError } = await service.from("notifications")
    .insert({ user_id: other.user!.id, type: "test", title: "Private notification" });
  expect(notificationError).toBeNull();

  const guest = makeClient();
  const guestDraft = await guest.from("listings").select("id").eq("id", draft!.id);
  expect(guestDraft.error).toBeNull();
  expect(guestDraft.data).toHaveLength(0);
  const guestNotifications = await guest.from("notifications").select("id");
  if (!guestNotifications.error) expect(guestNotifications.data).toHaveLength(0);

  const client = makeClient();
  const signIn = await client.auth.signInWithPassword({ email: "permission-member@example.com", password });
  expect(signIn.error).toBeNull();
  const hiddenDraft = await client.from("listings").select("id").eq("id", draft!.id);
  expect(hiddenDraft.error).toBeNull();
  expect(hiddenDraft.data).toHaveLength(0);
  const memberNotifications = await client.from("notifications").select("id").eq("user_id", other.user!.id);
  expect(memberNotifications.error).toBeNull();
  expect(memberNotifications.data).toHaveLength(0);
  const escalation = await client.from("user_roles").update({ role: "admin" }).eq("user_id", member.user!.id);
  if (!escalation.error) expect(escalation.data).toBeNull();
  const publish = await client.from("listings").insert({
    title: "Unauthorized", slug: "unauthorized-permission-test", publication_status: "published"
  });
  expect(publish.error).not.toBeNull();
  const moderation = await client.rpc("moderate_reported_content", {
    p_report_id: "00000000-0000-0000-0000-000000000000", p_hidden: true
  });
  expect(moderation.error).not.toBeNull();

  const storedRole = await service.from("user_roles").select("role").eq("user_id", member.user!.id).single();
  expect(storedRole.data?.role).toBe("member");
  const unauthorizedListing = await service.from("listings").select("id").eq("slug", "unauthorized-permission-test");
  expect(unauthorizedListing.data).toHaveLength(0);
});
