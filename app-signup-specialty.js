/* Fill specialty dropdown on signup + profile; expanded medical list */
(function () {
  var SPECS = [
    'Addiction Medicine',
    'Allergy & Immunology',
    'Anesthesiology',
    'Behavioral Health / Psychiatry',
    'Cardiology',
    'Chiropractic',
    'Critical Care',
    'Dentistry',
    'Dermatology',
    'Emergency Medicine',
    'Endocrinology',
    'Family Medicine',
    'Gastroenterology',
    'General Surgery',
    'Geriatrics',
    'Hematology',
    'Hospital Medicine',
    'Infectious Disease',
    'Internal Medicine',
    'Medical Coding / Billing',
    'Mental Health / Counseling',
    'Nephrology',
    'Neurology',
    'Nurse Practitioner',
    'OB/GYN',
    'Occupational Therapy',
    'Oncology',
    'Ophthalmology',
    'Orthopedics',
    'Otolaryngology (ENT)',
    'Pain Management',
    'Pathology',
    'Pediatrics',
    'Physical Medicine & Rehab',
    'Physical Therapy / Rehab',
    'Physician Assistant',
    'Plastic Surgery',
    'Podiatry',
    'Primary Care',
    'Pulmonology',
    'Radiology',
    'Rheumatology',
    'Sleep Medicine',
    'Sports Medicine',
    'Urgent Care',
    'Urology',
    'Vascular Surgery',
    'Other'
  ];

  function fillSelect(sel, selected) {
    if (!sel) return;
    var keep = selected || sel.value || '';
    if (sel.getAttribute('data-alaric-filled') === '1' && sel.options.length > 2) {
      if (keep) sel.value = keep;
      return;
    }
    var first = sel.options[0] && !sel.options[0].value ? sel.options[0].textContent : 'Select specialty';
    sel.innerHTML = '';
    var o0 = document.createElement('option');
    o0.value = '';
    o0.textContent = first || 'Select specialty';
    sel.appendChild(o0);
    SPECS.forEach(function (s) {
      var o = document.createElement('option');
      o.value = s;
      o.textContent = s;
      sel.appendChild(o);
    });
    if (keep) {
      var found = false;
      for (var i = 0; i < sel.options.length; i++) {
        if (sel.options[i].value === keep) { found = true; break; }
      }
      if (!found && keep) {
        var oc = document.createElement('option');
        oc.value = keep;
        oc.textContent = keep;
        sel.insertBefore(oc, sel.options[1] || null);
      }
      sel.value = keep;
    }
    sel.setAttribute('data-alaric-filled', '1');
    sel.disabled = false;
    sel.style.pointerEvents = 'auto';
  }

  function fillAll() {
    fillSelect(document.getElementById('suSpec'));
    var prof = document.getElementById('pfSpec') || document.getElementById('profileSpec') || document.querySelector('select[name="specialty"]');
    if (prof) fillSelect(prof, prof.value);
    document.querySelectorAll('select.specialty-select, select[data-specialty]').forEach(function (el) {
      fillSelect(el, el.value);
    });
  }

  function patchGlobal() {
    try {
      if (typeof SPECIALTIES !== 'undefined' && Array.isArray(SPECIALTIES)) {
        SPECIALTIES.length = 0;
        SPECS.forEach(function (s) { SPECIALTIES.push(s); });
      }
      window.ALARIC_SPECIALTIES = SPECS;
    } catch (e) {}
  }

  function enhanceSignupValidation() {
    try {
      if (typeof doSignup !== 'function' || doSignup.__specFix) return;
      var _ds = doSignup;
      window.doSignup = async function () {
        fillAll();
        var sel = document.getElementById('suSpec');
        if (sel && !sel.value) {
          try {
            if (typeof showAuthError === 'function') {
              showAuthError('Please select your medical specialty.');
            }
          } catch (e) {}
          try { sel.focus(); } catch (e) {}
          return;
        }
        return _ds.apply(this, arguments);
      };
      window.doSignup.__specFix = true;
      var btn = document.getElementById('signupBtn');
      if (btn) {
        btn.onclick = function (e) {
          e.preventDefault();
          window.doSignup();
        };
      }
    } catch (e) {}
  }

  function boot() {
    patchGlobal();
    fillAll();
    enhanceSignupValidation();
    document.querySelectorAll('[data-tab="signup"]').forEach(function (b) {
      b.addEventListener('click', function () {
        setTimeout(fillAll, 50);
      });
    });
    var tabs = document.getElementById('authTabs');
    if (tabs) {
      tabs.addEventListener('click', function () {
        setTimeout(fillAll, 80);
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
  setTimeout(boot, 200);
  setTimeout(boot, 800);
})();
