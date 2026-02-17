import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL || "";
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

const supabase = supabaseUrl && supabaseServiceKey
  ? createClient(supabaseUrl, supabaseServiceKey)
  : null;

export interface AuthResult {
  userId: string;
  email: string;
  displayName: string;
}

export async function validateToken(token: string): Promise<AuthResult | null> {
  if (!supabase) {
    console.warn("Supabase not configured — auth disabled");
    return null;
  }

  try {
    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error || !user) return null;

    return {
      userId: user.id,
      email: user.email || "",
      displayName: user.user_metadata?.name || user.email || "Anonymous",
    };
  } catch {
    return null;
  }
}
