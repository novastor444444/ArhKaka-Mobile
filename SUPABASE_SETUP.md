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
7. `supabase/migrations/202612160001_sana_admin.sql` — grants the verified owner account the SANA administrator role and creates the protected post-deletion function.
8. `supabase/migrations/202612160002_sana_stories.sql` — creates real 24-hour image/video stories and their access rules.
9. `supabase/migrations/202612160003_sana_admin_moderation.sql` — connects the owner role to the existing admin console, enables report review, allows administrators to view all posts, and tightens story ownership rules.
10. `supabase/migrations/202612160004_sana_privacy_realtime_directories.sql` — enforces profile privacy in database policies, adds page/group membership, and enables realtime messages and in-app notifications.

If the owner/admin SQL (step 7) has already been run successfully, do not repeat it. Apply any missing migrations 8, 9, and 10 once, in order. The app's admin console checks `public.is_sana_admin()`; after applying the SQL, sign out and sign back in so the app refreshes the administrator permission.

Run each SQL file in Supabase Dashboard > SQL Editor. The migration is additive but its policy creation is intended to be run once on a database that has the original schema applied. Do not run it repeatedly without checking existing policies.

## Current implementation status

The app now includes client screens for direct text conversations, friend-request acceptance/decline, in-app notifications, and page/group join/leave membership. Profile visibility is enforced through row-level security for profile and post reads. These features depend on the SQL migrations above being applied. Video discovery, push notifications, member suspension/ban controls, role management, full page/group management, and reward administration are still future work. Direct messages and in-app notifications now receive live updates while the relevant screen is open; push notifications that appear when the app is closed still require Expo push credentials and a secure server-side sender. The in-app admin console currently supports real member/post visibility, post deletion, report status review, and feedback status review; it does not yet provide account suspension or cash/reward controls. Do not treat any feature as production-ready until authorization rules and multi-account device tests are complete.

For production, configure SMTP, review RLS with test accounts, configure storage limits and moderation, and test with at least two independent user accounts. Never share the Supabase service-role key.
