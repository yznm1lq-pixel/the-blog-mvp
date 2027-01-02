# قاعدة البيانات

مشروع Supabase: `almodawana` (المعرّف `xbllwblprosodudmhsqw`، منطقة ap-south-1).
المخطط مطبّق كترحيل باسم `almodawana_core`: الجداول وسياسات الصفوف ودوال إنشاء المساحة والانضمام.
لتنزيل الترحيل إلى هنا: `supabase link --project-ref xbllwblprosodudmhsqw && supabase db pull`.

إعدادات يدوية في لوحة Supabase (Authentication):
- Sign In / Providers → Email: عطّل «Confirm email» للتجربة، أو اربط SMTP خاصاً (البريد المدمج محدود جداً).
- URL Configuration: اجعل Site URL رابط الموقع.

بلاغات الدعم في جدول `support_reports`.

## صفحة النشرات
لا تظهر في `/nashrat` إلا نشرات المساحات المعتمدة (الرابط المباشر للنشرة يعمل دائماً).
لاعتماد مساحة: Table Editor ← `workspaces` ← فعّل `listed`. ترحيل: `publications_listing_approval`.

## الصفحات الخاصة (`/rowad` و`/maz` و`/yazan`)

ترحيل `private_studios` يضيف جداول `studio_members` و`studio_codes` و`studio_states` و`studio_media` ودالة `claim_studio`.
لا يقرأ البيانات أو يعدّلها إلا عضو في الصفحة (RLS)، والعضوية لا تُنال إلا برمز تفعيل يُستخدم مرة واحدة.

لإصدار رمز جديد (يُخزَّن مجزّأً فقط):

```sql
insert into studio_codes (slug, code_hash)
values ('maz', encode(sha256(convert_to(lower('الرمز-هنا'), 'utf8')), 'hex'));
```

لسحب وصول شخص: احذف صفه من `studio_members`.

ترحيل `studio_requests` يضيف طلبات القوالب. العضو يرسل ويرى طلباته فقط، ومن له صف `admin` في `studio_members` يرى الكل ويغيّر الحالة من `/private`.

ترحيل `lock_platform_admin`: يقفل إنشاء المساحات، ويضيف `studio_spaces` و`early_access` و`studio_joins` و`studio_feedback`، ودوال الأدمن `approve_join` و`admin_accounts`.
لفتح المنصة لاحقاً: احذف التحويلات من `next.config.ts` وأعد `grant execute` على `create_workspace` و`join_workspace` للدور `authenticated`.

ترحيل `team_roles_and_invites`: لكل عضو دور (`manager` أو `member`)، ومدير الصفحة يدعو برابط (`studio_invites`) ويقبل ويزيل عبر دوال `team_*`. أول معتمد في صفحة يصير مديرها. اعتماد المحتوى من المدير مقيد في الواجهة فقط.

ترحيل `profiles_space_mode_member_cap`: ملف لكل عضو (`profile_save` لصاحبه فقط)، ونوع الحساب شخصي أو فريق (`set_space_mode`)، وحد خمسة أعضاء يفرضه مشغّل `cap_members` على كل طرق الإضافة.

ترحيل `invite_shows_identity_name`: صفحة الدعوة تعرض اسم الجهة كما هو في هويتها.

ترحيل `admin_pages_summary`: دالة `admin_pages` ترجع للأدمن أعداداً لكل صفحة، بدون المحتوى.

ترحيل `support_report_status`: عمود حالة للبلاغات، يعدّله الأدمن وحده.

ترحيل `admin_pages_count_plan_ideas`: عدّ الأفكار يشمل بطاقات المسار بمرحلة «فكرة».

ترحيلات `rename_space_and_request_details` و`request_details_grant` و`request_files_policy_fix`: دالة `rename_space` للمدير، وإجابات طلب القالب، وجدول مرفقاته `studio_request_files`.

ترحيل `early_access_pipeline`: الجوال ومراحل طلب التجربة المسبقة، ودالتا `early_trial` و`invite_trial`، ودخول صاحب الطلب مديراً لحسابه عبر `join_with_invite`.

ترحيل `support_report_insert_columns`: مُرسل البلاغ لا يحدد حالته ولا تاريخه.

ترحيل `account_controls_and_request_limits`: إيقاف وحذف الصفحات والمستخدمين (`studio_holds` ودوال `admin_*`)، وطلبان بالكثير لكل شخص.

ترحيل `template_proposals`: جدول `studio_proposals` لخيارات القوالب، ودالة `proposal_decide` (الرفض لازم له سبب).

التحقق الأمني: أضف `NEXT_PUBLIC_TURNSTILE_SITE_KEY` في Vercel (الإنتاج والمعاينة) وانشر، ثم فعّل CAPTCHA في Supabase بالمفتاح السري. الترتيب مهم: التفعيل قبل النشر يوقف الدخول.
