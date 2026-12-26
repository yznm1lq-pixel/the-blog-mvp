import { createClient } from "@supabase/supabase-js";

// الرابط والمفتاح "القابل للنشر" عامّان بطبيعتهما. الحماية في سياسات الصفوف داخل قاعدة البيانات.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://xbllwblprosodudmhsqw.supabase.co";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_4PI04pd2mgaMRphIbvS2Dw_qenPPgO-";

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
