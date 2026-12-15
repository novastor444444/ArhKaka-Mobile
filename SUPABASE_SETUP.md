# ArhKaka mobile backend setup

The mobile app is being prepared to use Supabase for real accounts and data.

1. Create a Supabase project.
2. In SQL Editor, run `supabase/schema.sql`.
3. Copy `.env.example` to `.env` and fill in the Project URL and publishable/anon key.
4. In Authentication > URL Configuration, set the allowed redirect URL for the app.
5. In Authentication > Providers > Email, enable email confirmation and configure SMTP for reliable delivery. The built-in email service has low sending limits and is not suitable for production.
6. In Authentication > Email Templates > Confirm signup, replace the confirmation link with the OTP variable `{{ .Token }}` (for example: `<p>رمز تفعيل حسابك في سَنا سودان: <strong>{{ .Token }}</strong></p>`). The app now asks the user to enter this code. Keep email confirmations enabled. Also set the Magic Link template to `{{ .Token }}` if you want code-based email sign-in later.
7. Never put the Supabase service_role key in the mobile app or commit secrets to GitHub.

Until the project URL/key and email provider are configured, real sign-up, verification emails, password reset, and persistent profiles cannot work.


## Additional social database and media setup

After running `supabase/schema.sql`, run these files once, in this order:

1. `supabase/migrations/20261215_core_social.sql` — adds audience-aware posts, media metadata, friendships, follows, conversations, messages, notifications, blocks, and reports with row-level security.
2. `supabase/migrations/20261215_saved_posts.sql` — enables saved posts.
3. `supabase/migrations/20261215_admin_console.sql` — creates the admin roles, feedback, settings, pages, and groups foundation.
4. `supabase/migrations/20261215_post_reactions.sql` — enables the five reactions, counts, owner notifications, and live reaction events.
5. `supabase/migrations/20261215_social_notifications.sql` — generates notifications for likes, comments, follows, friend requests, and direct messages.
6. `supabase/storage.sql` — creates the private `arhkaka-media` storage bucket and access policies.

Run each SQL file in Supabase Dashboard > SQL Editor. The migration is additive but its policy creation is intended to be run once on a database that has the original schema applied. Do not run it repeatedly without checking existing policies.

## Current implementation status

The app now includes client screens for direct text conversations, friend-request acceptance/decline, and in-app notifications. These features depend on the SQL migrations above being applied. Video discovery, push notifications, full page/group management, complete admin operations, and reward administration are still future work. Do not treat any feature as production-ready until authorization rules and multi-account device tests are complete.

For production, configure SMTP, review RLS with test accounts, configure storage limits and moderation, and test with at least two independent user accounts. Never share the Supabase service-role key.
