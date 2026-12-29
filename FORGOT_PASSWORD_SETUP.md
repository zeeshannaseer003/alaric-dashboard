# Forgot password — setup (one-time)

App already sends reset email via Supabase Auth. You only configure **where** the link goes and **that** email is enabled.

## 1. Site URL + redirect (required)

1. Open Supabase Dashboard → Authentication → URL Configuration
2. **Site URL:** `https://alarichealthservices.org`
3. **Redirect URLs** — add:
   - `https://alarichealthservices.org`
   - `https://alarichealthservices.org/`
   - `https://alarichealthservices.org/**`
4. Save

## 2. Reset email template (required)

1. Authentication → Emails → Reset Password
2. Enable the template
3. Keep `{{ .ConfirmationURL }}` in the body

## 3. Optional: custom SMTP

Project Settings → Authentication → SMTP (Resend / SendGrid) for higher limits.

## 4. Test

1. Site → Forgot password? → real email
2. Open link from inbox
3. Set new password modal → Save → login

No extra server job is required — Supabase emails automatically on **Send Reset Link**.
