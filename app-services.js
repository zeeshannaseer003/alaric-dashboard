/* Alaric Health Services — pricing packages only (no duplicate capability blocks) */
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
      blurb: 'End-to-end billing from eligibility through collections.',
      pricing: [
        { amount: '5%', unit: 'of collections', note: 'Full package included' },
        { pre: 'or', amount: '$15', unit: '/ hour' }
      ],
      features: [
        'Eligibility & benefits verification',
        'Medical coding support',
        'Claim scrubbing & submission',
        'Denial management & appeals',
        'ERA / EOB payment posting',
        'A/R follow-up',
        'Patient statements',
        'Prior authorization coordination',
        'Monthly performance summary'
      ]
    },
    {
      id: 'cred',
      icon: '02',
      name: 'Credentialing & Enrollment',
      blurb: 'Payer enrollment, CAQH, Medicare/Medicaid, maintenance.',
      pricing: [{ amount: '$150', unit: '/ application', note: 'One-time per application' }],
      features: [
        'Document collection',
        'CAQH profile management',
        'Payer applications',
        'Medicare & Medicaid enrollment',
        'Group linking & locations',
        'Follow-up until approval',
        'Re-credentialing support'
      ]
    },
    {
      id: 'va',
      icon: '03',
      name: 'Front Desk & Virtual Assistance',
      blurb: 'Scheduling, intake, calls, and patient help desk.',
      pricing: [
        { amount: '$1,500', unit: '/ month', note: 'Dedicated support · weekdays' },
        { pre: 'or', amount: '$10', unit: '/ hour' }
      ],
      features: [
        'Call handling & message triage',
        'Appointment scheduling',
        'Registration & intake',
        'Eligibility checks',
        'EHR data entry support',
        'Portal & billing inquiry help',
        'Telehealth coordination'
      ]
    },
    {
      id: 'patient',
      icon: '04',
      name: 'Patient Experience Support',
      blurb: 'Reminders, recall, and outreach to reduce no-shows.',
      pricing: [{ amount: 'Custom', unit: 'quote', note: 'Scoped to volume' }],
      features: [
        'Appointment reminders',
        'No-show & recall outreach',
        'Portal enrollment help',
        'New patient onboarding scripts',
        'Escalation rules',
        'Monthly engagement summary'
      ]
    },
    {
      id: 'digital',
      icon: '05',
      name: 'Digital Presence & Marketing',
      blurb: 'Website, search, ads, and social in one workstream.',
      pricing: [
        { amount: '$700', unit: 'first month', note: 'Foundation setup' },
        { pre: 'then', amount: '$400', unit: '/ month' }
      ],
      features: [
        'Website build or refresh',
        'Google Business Profile',
        'Local search basics',
        'Social posting calendar',
        'Ad setup support',
        'Monthly content plan'
      ]
    },
    {
      id: 'ops',
      icon: '06',
      name: 'Practice Operations Desk',
      blurb: 'Day-to-day admin coordination across desk and vendors.',
      pricing: [{ amount: 'Custom', unit: 'retainer', note: 'Hours / month' }],
      features: [
        'Task queue tracking',
        'Vendor follow-up',
        'SOP drafting help',
        'Weekly ops summary',
        'Audit prep checklist',
        'Owner weekly digest'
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

  function pageAlaricServices() {
    var h = '';
    h += '<div class="svc-hero">';
    h += '<p class="svc-eyebrow">Alaric Health Services</p>';
    h += '<h1>Service pricing</h1>';
    h += '<p class="svc-lead">Clear packages for billing, credentialing, desk support, patient outreach, digital presence, and operations. Every request includes a free 15-minute consultation.</p>';
    h += '<div class="bar"><button class="btn" data-act="svc" data-id="General consultation">Book free consultation</button></div>';
    h += '</div>';
    h += '<div class="ps-grid">';
    ALARIC_SERVICES.forEach(function (s) {
      h += cardHtml(s);
    });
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

    if (typeof PAGES !== 'undefined' && PAGES.premium) {
      PAGES.premium.fn = pageAlaricServices;
    }
  });
})();
