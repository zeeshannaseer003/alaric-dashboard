// Supabase Edge Function: notify-admin
// Deploy: supabase functions deploy notify-admin
// Secrets: RESEND_API_KEY, ADMIN_EMAIL

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY') || ''
const ADMIN_EMAIL = Deno.env.get('ADMIN_EMAIL') || 'zeeshannaseer003@gmail.com'
const FROM = Deno.env.get('EMAIL_FROM') || 'Alaric <onboarding@resend.dev>'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const { type, title, body, to } = await req.json()
    if (!RESEND_API_KEY) {
      return new Response(JSON.stringify({ ok: false, error: 'RESEND_API_KEY not set' }), {
        status: 500, headers: { ...cors, 'Content-Type': 'application/json' }
      })
    }
    const subject = title || (type === 'signup' ? 'New Alaric signup pending approval' : 'Alaric notification')
    const html = `<p>${(body || '').replace(/</g, '&lt;')}</p><p style="color:#64748b;font-size:12px">Alaric Health · alarichealthservices.org</p>`
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: FROM,
        to: [to || ADMIN_EMAIL],
        subject,
        html,
      }),
    })
    const data = await r.json()
    if (!r.ok) {
      return new Response(JSON.stringify({ ok: false, error: data }), {
        status: 500, headers: { ...cors, 'Content-Type': 'application/json' }
      })
    }
    return new Response(JSON.stringify({ ok: true, data }), {
      headers: { ...cors, 'Content-Type': 'application/json' }
    })
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: String(e) }), {
      status: 500, headers: { ...cors, 'Content-Type': 'application/json' }
    })
  }
})
