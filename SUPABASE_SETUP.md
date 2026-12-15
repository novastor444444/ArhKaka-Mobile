# ArhKaka mobile backend setup

The mobile app is being prepared to use Supabase for real accounts and data.

1. Create a Supabase project.
2. In SQL Editor, run `supabase/schema.sql`.
3. Copy `.env.example` to `.env` and fill in the Project URL and publishable/anon key.
4. In Authentication > URL Configuration, set the allowed redirect URL for the app.
5. In Authentication > Providers > Email, enable email confirmation and configure SMTP for reliable delivery. The built-in email service has low sending limits and is not suitable for production.
6. Never put the Supabase service_role key in the mobile app or commit secrets to GitHub.

Until the project URL/key and email provider are configured, real sign-up, verification emails, password reset, and persistent profiles cannot work.
