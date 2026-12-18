/* ==========================================================================
   Mega Launches Estate — script.js
   Plain vanilla JavaScript, no dependencies, no build step.
   Sections:
   1. Site configuration (edit here to change contact details)
   2. Helpers
   3. WhatsApp links
   4. Header, mobile navigation & demo notice
   5. Property filters (properties.html)
   6. Gallery (property detail pages)
   7. Enquiry forms: validation, message review, WhatsApp & copy
   8. Scroll reveal, footer year
   ========================================================================== */
(function () {
  'use strict';

  /* 1. Site configuration ------------------------------------------------- */
  var SITE = {
    name: 'Mega Launches Estate',
    whatsapp: '2348033531140',            // wa.me number, country code, no +
    phoneDisplay: '+234 803 353 1140',
    email: 'info@megalaunches.ng',        // demonstration address — replace before launch
    demoMode: true,                       // false hides the demonstration notice bar
    defaultMessage: "Hello Mega Launches Estate, I'd like to make an enquiry about your properties and services."
  };

  /* 2. Helpers ------------------------------------------------------------ */
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function clean(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
  function digits(v) { return String(v || '').replace(/\D/g, ''); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function normalisePhone(value) {
    var d = digits(value);
    if (d.indexOf('00') === 0) { d = d.slice(2); }
    if (/^0\d{10}$/.test(d)) { return d; }          // 0803 353 1140
    if (/^234\d{10}$/.test(d)) { return d; }        // +234 803 353 1140
    if (/^[789]\d{9}$/.test(d)) { return '0' + d; } // 803 353 1140
    return '';
  }

  function waLink(message) {
    return 'https://wa.me/' + SITE.whatsapp + '?text=' + encodeURIComponent(message);
  }

  function safeReplaceUrl(url) {
    try { window.history.replaceState(null, '', url); } catch (e) { /* file:// or sandboxed view */ }
  }

  /* 3. WhatsApp links ----------------------------------------------------- */
  function initWhatsAppLinks() {
    $all('[data-wa]').forEach(function (el) {
      var kind = el.getAttribute('data-wa');
      var msg;
      if (kind === 'property') {
        var property = el.getAttribute('data-property') || 'one of your listings';
        var location = el.getAttribute('data-location') || 'Abuja';
        msg = "Hello Mega Launches Estate, I'm interested in " + property + ' in ' + location + '.\n' +
              'The listing shows Price on Request. Please share the available details.';
      } else if (kind === 'project') {
        var project = el.getAttribute('data-project') || 'one of your projects';
        var ploc = el.getAttribute('data-location') || 'Abuja';
        msg = "Hello Mega Launches Estate, I'd like to ask about " + project + ' in ' + ploc + '.\n' +
              'Please share the available details.';
      } else {
        msg = SITE.defaultMessage;
      }
      el.setAttribute('href', waLink(msg));
      if (el.tagName === 'A') {
        el.setAttribute('target', '_blank');
        el.setAttribute('rel', 'noopener');
      }
    });
  }

  /* 4. Header, mobile navigation & demo notice ---------------------------- */
  function initHeader() {
    var header = $('#site-header');
    if (!header) { return; }
    var onScroll = function () {
      header.classList.toggle('is-scrolled', window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  function initMobileNav() {
    var toggle = $('[data-nav-toggle]');
    var nav = $('#mobile-nav');
    if (!toggle || !nav) { return; }
    var closeBtns = $all('[data-nav-close]', nav);
    var panel = $('.mobile-nav__panel', nav);
    var lastFocus = null;

    function focusables() {
      return $all('a[href], button:not([disabled])', panel).filter(function (el) {
        return el.offsetParent !== null;
      });
    }
    function open() {
      lastFocus = document.activeElement;
      nav.classList.add('is-open');
      nav.setAttribute('aria-hidden', 'false');
      toggle.setAttribute('aria-expanded', 'true');
      document.body.classList.add('nav-open');
      var f = focusables();
      if (f.length) { f[0].focus(); }
    }
    function close(returnFocus) {
      nav.classList.remove('is-open');
      nav.setAttribute('aria-hidden', 'true');
      toggle.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('nav-open');
      if (returnFocus !== false) {
        (lastFocus || toggle).focus();
      }
    }

    toggle.addEventListener('click', open);
    closeBtns.forEach(function (btn) {
      btn.addEventListener('click', function () { close(); });
    });
    $all('a', nav).forEach(function (a) {
      a.addEventListener('click', function () { close(false); });
    });

    document.addEventListener('keydown', function (e) {
      if (!nav.classList.contains('is-open')) { return; }
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key !== 'Tab') { return; }
      var f = focusables();
      if (!f.length) { return; }
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth >= 1000 && nav.classList.contains('is-open')) { close(false); }
    });
  }

  function initDemoBar() {
    if (SITE.demoMode) { return; }
    $all('[data-demo-bar]').forEach(function (el) { el.hidden = true; });
  }

  /* 5. Property filters (properties.html) --------------------------------- */
  function initFilters() {
    var formEl = $('#property-filters');
    var grid = $('#property-grid');
    if (!formEl || !grid) { return; }
    var cards = $all('[data-location][data-type]', grid);
    var locSel = $('#filter-location');
    var typeSel = $('#filter-type');
    var clearBtn = $('#filter-clear');
    var countEl = $('#results-count');
    var emptyEl = $('#properties-empty');
    var emptyClear = $('#empty-clear');
    var params = new URLSearchParams(window.location.search);

    function validOption(sel, value) {
      if (!value) { return ''; }
      value = String(value).toLowerCase();
      var match = $all('option', sel).some(function (o) { return o.value === value; });
      return match ? value : '';
    }
    function labelOf(sel) {
      var o = sel.options[sel.selectedIndex];
      return o ? o.textContent : '';
    }
    function apply(pushUrl) {
      var loc = locSel.value;
      var type = typeSel.value;
      var shown = 0;
      cards.forEach(function (card) {
        var ok = (!loc || card.getAttribute('data-location') === loc) &&
                 (!type || card.getAttribute('data-type') === type);
        card.hidden = !ok;
        if (ok) { shown++; }
      });
      var text = 'Showing ' + shown + ' illustrative ' + (shown === 1 ? 'listing' : 'listings');
      if (loc) { text += ' in ' + labelOf(locSel); }
      if (type) { text += ' · ' + labelOf(typeSel); }
      if (countEl) { countEl.textContent = text; }
      if (emptyEl) { emptyEl.hidden = shown !== 0; }
      grid.hidden = shown === 0;

      if (pushUrl !== false) {
        var qs = [];
        if (loc) { qs.push('location=' + encodeURIComponent(loc)); }
        if (type) { qs.push('type=' + encodeURIComponent(type)); }
        var base = window.location.pathname;
        safeReplaceUrl(base + (qs.length ? '?' + qs.join('&') : '') + window.location.hash);
      }
    }
    function reset(announce) {
      locSel.value = '';
      typeSel.value = '';
      apply(true);
      if (announce !== false) { locSel.focus(); }
    }

    locSel.value = validOption(locSel, params.get('location'));
    typeSel.value = validOption(typeSel, params.get('type'));

    locSel.addEventListener('change', function () { apply(true); });
    typeSel.addEventListener('change', function () { apply(true); });
    formEl.addEventListener('submit', function (e) { e.preventDefault(); apply(true); });
    if (clearBtn) { clearBtn.addEventListener('click', function () { reset(true); }); }
    if (emptyClear) { emptyClear.addEventListener('click', function () { reset(true); }); }

    apply(false);
  }

  /* 6. Gallery (property detail pages) ------------------------------------ */
  function initGallery() {
    var gallery = $('[data-gallery]');
    if (!gallery) { return; }
    var main = $('[data-gallery-main]', gallery);
    var count = $('[data-gallery-count]', gallery);
    var live = $('[data-gallery-live]', gallery);
    var thumbs = $all('[data-gallery-thumb]', gallery);
    if (!main || !thumbs.length) { return; }

    function show(index, moveFocus) {
      var t = thumbs[index];
      if (!t) { return; }
      main.src = t.getAttribute('data-src');
      main.alt = t.getAttribute('data-alt') || '';
      thumbs.forEach(function (x, k) {
        x.setAttribute('aria-pressed', k === index ? 'true' : 'false');
        x.tabIndex = k === index ? 0 : -1;
      });
      if (count) { count.textContent = (index + 1) + ' / ' + thumbs.length; }
      if (live) { live.textContent = 'Showing image ' + (index + 1) + ' of ' + thumbs.length + ': ' + main.alt; }
      if (moveFocus) { t.focus(); }
    }

    thumbs.forEach(function (t, i) {
      t.addEventListener('click', function () { show(i); });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault(); show((i + 1) % thumbs.length, true);
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault(); show((i - 1 + thumbs.length) % thumbs.length, true);
        } else if (e.key === 'Home') {
          e.preventDefault(); show(0, true);
        } else if (e.key === 'End') {
          e.preventDefault(); show(thumbs.length - 1, true);
        }
      });
    });

    show(0, false);
  }

  /* 7. Enquiry forms ------------------------------------------------------ */
  var MESSAGES = {
    inspection: function (d) {
      return 'Hello Mega Launches Estate, I would like to request an inspection.\n\n' +
        'Property: ' + clean(d.property) + '\n' +
        'Location: ' + clean(d.location) + '\n' +
        'Name: ' + clean(d.name) + '\n' +
        'Phone: ' + clean(d.phone) + '\n' +
        'Preferred date: ' + prettyDate(d.date) + '\n' +
        'Preferred time: ' + clean(d.time) + '\n' +
        'Notes: ' + (clean(d.notes) || 'None') + '\n\n' +
        'I understand this is an inspection request, not a confirmed booking.';
    },
    find: function (d) {
      return "Hello Mega Launches Estate, I'd like help finding a property.\n\n" +
        'Name: ' + clean(d.name) + '\n' +
        'Phone: ' + clean(d.phone) + '\n' +
        'Preferred service: ' + clean(d.service) + '\n' +
        'Property type: ' + clean(d.type) + '\n' +
        'Preferred location: ' + clean(d.location) + '\n' +
        'Budget: ' + (clean(d.budget) || 'Not specified') + '\n' +
        'Additional requirements: ' + clean(d.requirements);
    },
    quote: function (d) {
      return "Hello Mega Launches Estate, I'd like a quote for a custom building.\n\n" +
        'Building type: ' + clean(d.buildingType) + '\n' +
        'Preferred location: ' + clean(d.location) + '\n' +
        'Name: ' + clean(d.name) + '\n' +
        'Phone: ' + clean(d.phone) + '\n' +
        'Requirements: ' + clean(d.requirements);
    },
    contact: function (d) {
      return "Hello Mega Launches Estate, I have an enquiry.\n\n" +
        'Name: ' + clean(d.name) + '\n' +
        'Phone: ' + clean(d.phone) + '\n' +
        'Email: ' + (clean(d.email) || 'Not provided') + '\n' +
        'Enquiry about: ' + clean(d.interest) + '\n' +
        'Message: ' + clean(d.message);
    }
  };

  function todayStart() {
    var n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), n.getDate());
  }
  function toDateValue(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function parseDateValue(v) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v || ''));
    if (!m) { return null; }
    var d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    if (d.getFullYear() !== Number(m[1]) || d.getMonth() !== Number(m[2]) - 1 || d.getDate() !== Number(m[3])) { return null; }
    return d;
  }
  function prettyDate(v) {
    var d = parseDateValue(v);
    if (!d) { return clean(v); }
    try {
      return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    } catch (e) {
      return toDateValue(d);
    }
  }

  function validateField(el) {
    var rule = el.getAttribute('data-rule') || 'text';
    var label = el.getAttribute('data-label') || 'this field';
    var v = (el.value || '').trim();

    if (rule === 'optional') { return ''; }
    if (!v) {
      if (el.required) {
        if (rule === 'name') { return 'Please enter your full name.'; }
        if (rule === 'select') { return 'Please select an option for ' + label + '.'; }
        if (rule === 'date') { return 'Please choose a preferred date.'; }
        if (rule === 'textarea') { return 'Please complete ' + label + '.'; }
        return 'Please enter ' + label + '.';
      }
      return '';
    }
    switch (rule) {
      case 'name':
        if (v.length < 2 || v.length > 80) { return 'Please enter a name between 2 and 80 characters.'; }
        break;
      case 'phone':
        if (!normalisePhone(v)) { return 'Enter a valid phone number, e.g. 0803 353 1140 or +234 803 353 1140.'; }
        break;
      case 'email':
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { return 'Enter a valid email address, or leave this field blank.'; }
        break;
      case 'date':
        var d = parseDateValue(v);
        if (!d) { return 'Please choose a valid date.'; }
        var today = todayStart();
        var max = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 365);
        if (d < today) { return 'Please choose a date from today onwards.'; }
        if (d > max) { return 'Please choose a date within the next 12 months.'; }
        break;
      case 'select':
        if (!v) { return 'Please select an option for ' + label + '.'; }
        break;
      case 'textarea':
        if (v.length < 10) { return 'Please add a little more detail (at least 10 characters).'; }
        if (v.length > 1000) { return 'Please keep this under 1,000 characters.'; }
        break;
      default:
        if (v.length < 2) { return 'Please complete ' + label + '.'; }
        if (v.length > 120) { return 'Please keep this under 120 characters.'; }
    }
    return '';
  }

  function legacyCopy(textarea) {
    try {
      textarea.focus();
      textarea.select();
      textarea.setSelectionRange(0, textarea.value.length);
      return document.execCommand('copy');
    } catch (e) {
      return false;
    }
  }

  function initForm(form) {
    var kind = form.getAttribute('data-kind');
    if (!kind || !MESSAGES[kind]) { return; }
    var fields = $all('[data-rule]', form);
    var summary = $('[data-form-summary]', form);
    var summaryList = $('[data-form-summary-list]', form);
    var review = $('[data-review]', form);
    var reviewHead = $('[data-review-heading]', form);
    var reviewText = $('[data-review-text]', form);
    var sendBtn = $('[data-review-send]', form);
    var copyBtn = $('[data-review-copy]', form);
    var copyStatus = $('[data-copy-status]', form);
    var attempted = false;

    function values() {
      var data = {};
      $all('input, select, textarea', form).forEach(function (el) {
        if (!el.name) { return; }
        if (el.tagName === 'SELECT' && el.value) {
          var opt = el.options[el.selectedIndex];
          data[el.name] = opt ? opt.textContent : el.value;
        } else {
          data[el.name] = el.value;
        }
      });
      return data;
    }
    function setError(el, message) {
      var errId = el.getAttribute('aria-describedby');
      if (!errId) {
        errId = el.id + '-error';
        el.setAttribute('aria-describedby', errId);
      }
      var errEl = document.getElementById(errId);
      if (message) {
        el.setAttribute('aria-invalid', 'true');
        if (errEl) { errEl.textContent = message; errEl.hidden = false; }
      } else {
        el.removeAttribute('aria-invalid');
        if (errEl) { errEl.textContent = ''; errEl.hidden = true; }
      }
    }
    function validateOne(el) {
      var msg = validateField(el);
      setError(el, msg);
      return !msg;
    }
    function updateReview() {
      if (!review || review.hidden) { return; }
      var message = MESSAGES[kind](values());
      if (reviewText) { reviewText.value = message; }
      if (sendBtn) { sendBtn.setAttribute('href', waLink(message)); }
      if (copyStatus) { copyStatus.textContent = ''; }
    }
    function showSummary(errors) {
      if (!summary || !summaryList) { return; }
      summaryList.innerHTML = '';
      errors.forEach(function (item) {
        var li = document.createElement('li');
        li.textContent = item.label + ': ' + item.message;
        summaryList.appendChild(li);
      });
      summary.hidden = errors.length === 0;
    }

    // Date limits
    fields.forEach(function (el) {
      if (el.getAttribute('data-rule') === 'date') {
        var t = todayStart();
        var max = new Date(t.getFullYear(), t.getMonth(), t.getDate() + 365);
        el.min = toDateValue(t);
        el.max = toDateValue(max);
      }
      if (el.tagName === 'TEXTAREA') {
        var counter = $('[data-char-count]', el.closest('.field') || form);
        if (counter) {
          var update = function () { counter.textContent = el.value.length + ' / 1,000'; };
          el.addEventListener('input', update);
          update();
        }
      }
      el.addEventListener('blur', function () {
        if (attempted || (el.value || '').trim() !== '') { validateOne(el); }
      });
      el.addEventListener('input', function () {
        if (attempted) { validateOne(el); }
        updateReview();
      });
      el.addEventListener('change', function () {
        if (attempted) { validateOne(el); }
        updateReview();
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      attempted = true;
      var errors = [];
      fields.forEach(function (el) {
        var ok = validateOne(el);
        if (!ok) {
          errors.push({ el: el, label: el.getAttribute('data-label') || el.name, message: validateField(el) });
        }
      });
      showSummary(errors);
      if (errors.length) {
        if (review) { review.hidden = true; }
        if (summary) {
          summary.setAttribute('tabindex', '-1');
          summary.focus();
          if (summary.scrollIntoView) { summary.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
        }
        return;
      }
      var message = MESSAGES[kind](values());
      if (reviewText) { reviewText.value = message; }
      if (sendBtn) { sendBtn.setAttribute('href', waLink(message)); }
      if (copyStatus) { copyStatus.textContent = ''; }
      if (review) {
        review.hidden = false;
        if (reviewHead) {
          reviewHead.setAttribute('tabindex', '-1');
          reviewHead.focus();
        }
        if (review.scrollIntoView) { review.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
      }
    });

    if (sendBtn) {
      sendBtn.addEventListener('click', function () {
        if (copyStatus) {
          copyStatus.textContent = 'Opening WhatsApp in a new tab. If nothing happened, copy the message and send it to ' + SITE.phoneDisplay + '.';
        }
      });
    }

    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        if (!reviewText) { return; }
        var done = function (ok) {
          if (copyStatus) {
            copyStatus.textContent = ok
              ? 'Message copied. Paste it into a chat with ' + SITE.phoneDisplay + ' on WhatsApp.'
              : 'Could not copy automatically. Select the text in the box above and copy it.';
          }
        };
        if (navigator.clipboard && window.isSecureContext) {
          navigator.clipboard.writeText(reviewText.value).then(function () { done(true); }, function () { done(legacyCopy(reviewText)); });
        } else {
          done(legacyCopy(reviewText));
        }
      });
    }
  }

  /* 8. Scroll reveal, footer year ----------------------------------------- */
  function initReveal() {
    var els = $all('.reveal');
    if (!els.length) { return; }
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
    els.forEach(function (el) { io.observe(el); });
  }

  function initYear() {
    var y = String(new Date().getFullYear());
    $all('[data-year]').forEach(function (el) { el.textContent = y; });
  }

  /* Boot ------------------------------------------------------------------ */
  function boot() {
    initWhatsAppLinks();
    initHeader();
    initMobileNav();
    initDemoBar();
    initFilters();
    initGallery();
    $all('form[data-enquiry]').forEach(initForm);
    initReveal();
    initYear();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
