import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { createClient } from "@supabase/supabase-js";

if (existsSync(".env.local")) loadEnvFile(".env.local");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.env.BOOTSTRAP_ADMIN_EMAIL;
const name = process.env.BOOTSTRAP_ADMIN_NAME;
const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;

if (!url || !key || !email || !name || !password) {
  throw new Error("Set the Supabase and BOOTSTRAP_ADMIN_* values in .env.local before bootstrapping.");
}
if (password.length < 10 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
  throw new Error("The temporary password needs 10+ characters, uppercase, lowercase, and a number.");
}

const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const { data, error } = await supabase.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
  user_metadata: { display_name: name },
  app_metadata: { role: "admin" },
});
if (error || !data.user) throw new Error(error?.message ?? "Could not create the administrator.");

const { error: profileError } = await supabase.from("profiles").update({
  display_name: name,
  role: "admin",
  is_active: true,
  must_change_password: true,
}).eq("id", data.user.id);
if (profileError) throw new Error(`Login created, but profile setup failed: ${profileError.message}`);

process.stdout.write(`BotLedger admin created for ${email}. Sign in and replace the temporary password.\n`);
