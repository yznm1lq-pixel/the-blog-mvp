# قاعدة البيانات

مشروع Supabase: `almodawana` (المعرّف `xbllwblprosodudmhsqw`، منطقة ap-south-1).
المخطط مطبّق كترحيل باسم `almodawana_core`: الجداول وسياسات الصفوف ودوال إنشاء المساحة والانضمام.
لتنزيل الترحيل إلى هنا: `supabase link --project-ref xbllwblprosodudmhsqw && supabase db pull`.

إعدادات يدوية في لوحة Supabase (Authentication):
- Sign In / Providers → Email: عطّل «Confirm email» للتجربة، أو اربط SMTP خاصاً (البريد المدمج محدود جداً).
- URL Configuration: اجعل Site URL رابط الموقع.

بلاغات الدعم في جدول `support_reports`.
