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

After running `supabase/schema.sql`, apply the following SQL files in this exact order in Supabase Dashboard > SQL Editor. Run each applicable file once; do not blindly rerun migrations that have already been applied.

1. `supabase/migrations/202612150001_core_social.sql` — core profile privacy fields, post audiences, media metadata, friendships, follows, conversations, messages, notifications, blocks, and reports.
2. `supabase/migrations/202612150002_admin_console.sql` — admin roles, feedback, app settings, pages, groups, and the legacy admin-check function.
3. `supabase/migrations/202612150003_social_notifications.sql` — in-app notifications for likes, comments, follows, friend requests, and messages.
4. `supabase/migrations/202612150004_post_reactions.sql` — the five reaction types, reaction notifications, and realtime events.
5. `supabase/migrations/202612150005_saved_posts.sql` — saved posts and the public avatar/cover image bucket.
6. `supabase/storage.sql` — the private post/story media bucket and its access policies.
7. `supabase/migrations/202612160001_sana_admin.sql` — the protected SANA administrator grant and post-deletion function.
8. `supabase/migrations/202612160002_sana_stories.sql` — the 24-hour stories table and media access rules.
9. `supabase/migrations/202612160003_sana_engagement_fixes.sql` — reconciles stories and reactions, migrates legacy likes, and tightens story media access.
10. `supabase/migrations/202612160004_sana_privacy_realtime_directories.sql` — profile/post privacy, page/group memberships, and realtime chat/notifications.
11. `supabase/migrations/202612160005_sana_profile_share_saved.sql` — idempotent saved-post policy repair and avatar bucket setup.
12. `supabase/migrations/202612160006_sana_complete_fixes.sql` — consolidated repair for admin bootstrap, stories, reactions, saved posts, and profile images.
13. `supabase/migrations/202612160007_sana_verification_badge.sql` — annual verification requests, private payment-receipt storage, and manual approval.
14. `supabase/migrations/202612160008_sana_verification_review_security.sql` — requires a receipt and a pending request before approval.
15. `supabase/migrations/202612160009_sana_verification_revocation_fix.sql` — fixes badge revocation status handling.
16. `supabase/migrations/202612160010_sana_verification_fee.sql` — fixes the annual fee at 30,000 SDG.
17. `supabase/migrations/202612160011_sana_admin_moderation.sql` — admin moderation permissions and stricter story ownership.
18. `supabase/migrations/202612160012_sana_secure_profile_privileges.sql` — prevents members from setting their own blue verification badge and restricts receipt paths to their own private folder.
19. `supabase/migrations/202612160013_sana_story_privacy.sql` — makes story and story-media visibility follow the owner's public/friends/private profile setting.

The admin bootstrap SQL currently matches the configured owner email inside the migration. If that is not the email of the intended owner account, change it before applying the admin bootstrap migration. Never place a service-role key in the app or repository.

The application cannot run database migrations on your behalf from GitHub. Committing SQL files only stores them in the repository; they must be executed in the linked Supabase project. The current chat does not have permission to inspect or modify that project's database, so database application and live RLS behavior remain unverified.

## Current implementation status

The app now includes client screens for direct text conversations, friend-request acceptance/decline, in-app notifications, and page/group join/leave membership. Profile visibility is enforced through row-level security for profile and post reads. These features depend on the SQL migrations above being applied. Video discovery, push notifications, member suspension/ban controls, role management, full page/group management, and reward administration are still future work. Direct messages and in-app notifications now receive live updates while the relevant screen is open; push notifications that appear when the app is closed still require Expo push credentials and a secure server-side sender. The in-app admin console currently supports real member/post visibility, post deletion, report status review, and feedback status review; it does not yet provide account suspension or cash/reward controls. Do not treat any feature as production-ready until authorization rules and multi-account device tests are complete.

For production, configure SMTP, review RLS with test accounts, configure storage limits and moderation, and test with at least two independent user accounts. Never share the Supabase service-role key.
