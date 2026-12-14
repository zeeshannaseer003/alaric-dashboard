/* Alaric Health Services catalog — practice-ops style layout (Alaric branding) */
(function () {
  function whenReady(fn, tries) {
    tries = tries || 0;
    if (typeof PAGES !== 'undefined') return fn();
    if (tries > 80) return;
    setTimeout(function () { whenReady(fn, tries + 1); }, 120);
  }

  var ALARIC_SERVICES = [
    {
      id: 'billing',
      icon: '01',
      name: 'Revenue Cycle & Medical Billing',
      featured: true,
      blurb: 'End-to-end billing from eligibility through collections, built for busy practices.',
      pricing: [
        { amount: '5%', unit: 'of collections', note: 'Full package included' },
        { pre: 'or', amount: '$15', unit: '/ hour' }
      ],
      features: [
        'Patient registration support & demographics review',
        'Insurance eligibility & benefits verification',
        'Charge capture & medical coding support',
        'Claim scrubbing & electronic submission',
        'Denial management & appeals follow-up',
        'ERA / EOB payment posting',
        'Accounts receivable follow-up',
        'Patient statements & balance support',
        'Prior authorization coordination',
        'Monthly performance summary'
      ]
    },
    {
      id: 'cred',
      icon: '02',
      name: 'Credentialing & Enrollment',
      blurb: 'Payer enrollment, CAQH, Medicare/Medicaid, and ongoing maintenance.',
      pricing: [{ amount: '$150', unit: '/ application', note: 'One-time per application' }],
      features: [
        'Document collection & checklist',
        'CAQH profile setup and updates',
        'Primary source verification support',
        'Commercial payer applications',
        'Medicare & Medicaid enrollment support',
        'Group linking & practice locations',
        'Follow-up on pending applications',
        'Approval confirmation tracking',
        'Post-enrollment setup notes',
        'Re-credentialing calendar support'
      ]
    },
    {
      id: 'va',
      icon: '03',
      name: 'Front Desk & Virtual Assistance',
      blurb: 'Scheduling, intake, calls, and patient help desk so your team stays focused on care.',
      pricing: [
        { amount: '$1,500', unit: '/ month', note: 'Dedicated support · weekdays' },
        { pre: 'or', amount: '$10', unit: '/ hour' }
      ],
      features: [
        'Inbound call handling & message triage',
        'Appointment scheduling & confirmations',
        'Patient registration & intake forms',
        'Eligibility checks before visits',
        'Referral and lab coordination',
        'EHR data entry support',
        'Prescription refill request routing',
        'Patient portal assistance',
        'Billing inquiry first response',
        'Telehealth visit coordination'
      ]
    },
    {
      id: 'patient',
      icon: '04',
      name: 'Patient Experience Support',
      blurb: 'Reminders, recall, and communication workflows that reduce no-shows.',
      pricing: [{ amount: 'Custom', unit: 'quote', note: 'Scoped to your call volume' }],
      features: [
        'Appointment reminder sequences',
        'No-show and recall outreach',
        'Secure message triage support',
        'New patient onboarding scripts',
        'Satisfaction follow-up calls',
        'Portal enrollment help',
        'Multi-location schedule coordination',
        'After-hours message log',
        'Escalation to clinical staff rules',
        'Monthly engagement summary'
      ]
    },
    {
      id: 'digital',
      icon: '05',
      name: 'Digital Presence & Marketing',
      blurb: 'Website, search visibility, ads, and social — managed as one workstream.',
      pricing: [
        { amount: '$700', unit: 'first month', note: 'Includes foundation setup' },
        { pre: 'then', amount: '$400', unit: '/ month ongoing' }
      ],
      features: [
        'Practice website build or refresh',
        'Google Business Profile setup',
        'Local search basics',
        'Social media posting calendar',
        'Ad campaign setup support',
        'Landing pages for services',
        'Review request workflow',
        'Basic analytics reporting',
        'Brand kit alignment (colors/logo)',
        'Monthly content plan'
      ]
    },
    {
      id: 'ops',
      icon: '06',
      name: 'Practice Operations Desk',
      blurb: 'Day-to-day administrative coordination across billing, desk, and vendors.',
      pricing: [{ amount: 'Custom', unit: 'retainer', note: 'Based on hours / month' }],
      features: [
        'Task queue and status tracking',
        'Vendor and clearinghouse follow-up',
        'Staff onboarding checklist support',
        'Policy and SOP drafting help',
        'Payer portal password hygiene notes',
        'Weekly ops standup summary',
        'Document library organization',
        'Audit preparation checklist',
        'Cross-service ticket routing',
        'Owner weekly digest'
      ]
    }
  ];

  var CAPABILITIES = [
    {
      title: 'Clinical & administrative operations',
      items: [
        'Charting and documentation support workflows',
        'Specialty-friendly templates guidance',
        'Scheduling and resource coordination',
        'Secure messaging triage',
        'Telehealth visit logistics'
      ]
    },
    {
      title: 'Billing & collections',
      items: [
        'Eligibility and benefits checks',
        'Coding review and claim submission',
        'Denial prevention and appeals',
        'Payment posting and reconciliation',
        'Patient balance communication'
      ]
    },
    {
      title: 'Patient experience',
      items: [
        'Online scheduling assistance',
        'Reminders and recall',
        'Self check-in support scripts',
        'Portal enrollment help',
        'Clear front-desk handoffs'
      ]
    },
    {
      title: 'Insight & compliance hygiene',
      items: [
        'Simple KPI summaries (claims, A/R, no-shows)',
        'Access and role reminders for staff',
        'Audit trail awareness for admins',
        'Document retention checklists',
        'Vendor BAA awareness notes'
      ]
    }
  ];

  function escT(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function cardHtml(s) {
    var main = s.pricing[0];
    var rest = s.pricing.slice(1);
    var h = '<div class="ps-card' + (s.featured ? ' ps-featured' : '') + '">';
    h += '<div class="ps-kicker">' + escT(s.icon) + '</div>';
    h += '<div class="ps-name">' + escT(s.name) + '</div>';
    h += '<div class="ps-blurb">' + escT(s.blurb) + '</div>';
    h += '<div class="ps-amount">' + escT(main.amount) + '<span> ' + escT(main.unit) + '</span></div>';
    if (main.note) h += '<div class="ps-note">' + escT(main.note) + '</div>';
    rest.forEach(function (p) {
      h += '<div class="ps-alt">' + (p.pre ? '<em>' + escT(p.pre) + '</em> ' : '') +
        '<b>' + escT(p.amount) + '</b> ' + escT(p.unit) + '</div>';
    });
    h += '<ul class="ps-list">';
    (s.features || []).forEach(function (f) {
      h += '<li>' + escT(f) + '</li>';
    });
    h += '</ul>';
    h += '<button class="btn" data-act="svc" data-id="' + escT(s.name) + '">Request this service</button>';
    h += '</div>';
    return h;
  }

  function capabilitiesHtml() {
    var h = '<div class="svc-cap-grid">';
    CAPABILITIES.forEach(function (c) {
      h += '<div class="card svc-cap"><h3>' + escT(c.title) + '</h3><ul class="ps-list">';
      c.items.forEach(function (it) {
        h += '<li>' + escT(it) + '</li>';
      });
      h += '</ul></div>';
    });
    h += '</div>';
    return h;
  }

  function pageAlaricServices() {
    var h = '';
    h += '<div class="svc-hero">';
    h += '<p class="svc-eyebrow">Alaric Health Services</p>';
    h += '<h1>Practice support built for clinicians</h1>';
    h += '<p class="svc-lead">Billing, credentialing, front desk, patient outreach, and digital presence — coordinated under one partner, in the same calm Alaric workspace you already use.</p>';
    h += '<div class="bar">';
    h += '<button class="btn" data-act="svc" data-id="General consultation">Book free 15-min consultation</button>';
    h += '<button class="btn o" data-act="nav" data-id="feed">Back to community</button>';
    h += '</div></div>';

    h += '<div class="stats">';
    h += '<div class="stat"><div class="v">6</div><div class="l">Service lines</div></div>';
    h += '<div class="stat"><div class="v">15 min</div><div class="l">Free consult</div></div>';
    h += '<div class="stat"><div class="v">1</div><div class="l">Partner desk</div></div>';
    h += '</div>';

    h += '<h2 class="ps-h2">What we help practices run</h2>';
    h += '<p class="sub">Clear workstreams — not a pile of disconnected vendors.</p>';
    h += capabilitiesHtml();

    h += '<h2 class="ps-h2">Service packages</h2>';
    h += '<p class="sub">Pick a line of work or ask for a combined plan. Pricing is shown so you can plan; final scope is confirmed on the consult call.</p>';
    h += '<div class="ps-grid">';
    ALARIC_SERVICES.forEach(function (s) {
      h += cardHtml(s);
    });
    h += '</div>';

    h += '<div class="card svc-steps">';
    h += '<h2 class="ps-h2" style="margin-top:0">How engagement works</h2>';
    h += '<ol class="svc-ol">';
    h += '<li><b>Request</b> — Choose a service or general consult from this page.</li>';
    h += '<li><b>Short call</b> — 15 minutes to confirm volume, systems, and priorities.</li>';
    h += '<li><b>Kickoff</b> — Access checklist, contacts, and first-week tasks.</li>';
    h += '<li><b>Weekly rhythm</b> — Status on claims, desk work, or campaigns as scoped.</li>';
    h += '</ol></div>';

    h += '<div class="card" style="text-align:center;padding:28px">';
    h += '<div style="font-weight:700;font-size:1.15rem;margin-bottom:8px">Not sure where to start?</div>';
    h += '<p class="sub" style="margin-bottom:16px">Tell us your biggest bottleneck — denials, credentialing lag, phones, or online presence.</p>';
    h += '<button class="btn" data-act="svc" data-id="General consultation">Book free consultation</button>';
    h += '</div>';

    return h;
  }

  whenReady(function () {
    try {
      if (typeof SERVICES !== 'undefined') {
        SERVICES.length = 0;
        ALARIC_SERVICES.forEach(function (s) {
          SERVICES.push({
            id: s.id,
            icon: s.icon,
            name: s.name,
            featured: !!s.featured,
            blurb: s.blurb,
            pricing: s.pricing,
            features: s.features
          });
        });
      }
    } catch (e) {}

    if (typeof PAGES !== 'undefined') {
      if (PAGES.premium) PAGES.premium.fn = pageAlaricServices;
      PAGES.alaricServices = { label: 'Services overview', fn: pageAlaricServices };
    }
    try {
      if (typeof NAV_ADMIN !== 'undefined') {
        var g = NAV_ADMIN.find(function (x) { return x[0] === 'Premium'; });
        if (g && g[1].indexOf('premium') < 0) g[1].unshift('premium');
      }
    } catch (e) {}
  });
})();
