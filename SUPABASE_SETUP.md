# ArhKaka mobile backend setup

The mobile app is being prepared to use Supabase for real accounts and data.

1. Create a Supabase project.
2. In SQL Editor, run `supabase/schema.sql`.
3. Copy `.env.example` to `.env` and fill in the Project URL and publishable/anon key.
4. In Authentication > URL Configuration, set the allowed redirect URL for the app.
5. In Authentication > Providers > Email, enable email confirmation and configure SMTP for reliable delivery. The built-in email service has low sending limits and is not suitable for production.
6. Never put the Supabase service_role key in the mobile app or commit secrets to GitHub.

Until the project URL/key and email provider are configured, real sign-up, verification emails, password reset, and persistent profiles cannot work.


## Additional social database and media setup

After running `supabase/schema.sql`, run these files once, in this order:

1. `supabase/migrations/20261215_core_social.sql` — adds audience-aware posts, media metadata, friendships, follows, conversations, messages, notifications, blocks, and reports with row-level security.
2. `supabase/storage.sql` — creates the private `arhkaka-media` storage bucket and access policies.

Run each SQL file in Supabase Dashboard > SQL Editor. The migration is additive but its policy creation is intended to be run once on a database that has the original schema applied. Do not run it repeatedly without checking existing policies.

## Current implementation status

The database additions are groundwork, not a claim that every screen is connected. The current mobile UI still contains placeholder people and suggested posts, and chat, video, push notifications, page/group management, admin tools, and reward administration are not complete. Do not treat these as production features until their client flows, authorization rules, and device tests are implemented.

For production, configure SMTP, review RLS with test accounts, configure storage limits and moderation, and test with at least two independent user accounts. Never share the Supabase service-role key.
