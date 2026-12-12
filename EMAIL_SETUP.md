# Alaric email notifications setup

## 1) Supabase Auth emails (password reset + confirm)

1. Supabase Dashboard → **Authentication** → **URL Configuration**
2. Site URL: `https://alarichealthservices.org`
3. Redirect URLs add:
   - `https://alarichealthservices.org`
   - `https://alarichealthservices.org/**`
4. **Authentication → Emails**: keep templates enabled for Reset Password (and Confirm if you use email confirm).

Forgot-password on the site already calls `resetPasswordForEmail` with `redirectTo` = your domain.

## 2) In-app admin notifications

1. SQL Editor → run `supabase-email.sql` from this repo.
2. Admin menu → **Control → Notifications**
3. New signups create a row for each admin profile.

## 3) Real email to admin (Resend + Edge Function)

1. Create free account at [resend.com](https://resend.com) → API key.
2. Install Supabase CLI and login.
3. From project folder:

```bash
supabase functions new notify-admin
# paste code from supabase/functions/notify-admin/index.ts
supabase secrets set RESEND_API_KEY=re_xxx ADMIN_EMAIL=zeeshannaseer003@gmail.com
supabase functions deploy notify-admin
```

4. Until you verify a domain, Resend only sends to your own signup email. Then set `EMAIL_FROM` to your domain sender.

5. Site already POSTs to `/functions/v1/notify-admin` on new signup (fails quietly if not deployed).

## 4) Test checklist

- [ ] Forgot password receives mail
- [ ] SQL notifications table exists
- [ ] New test signup → admin Notifications page shows alert
- [ ] Edge function deployed → admin email arrives
