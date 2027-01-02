/* Robert LaVilla Digital — site behaviour. Vanilla JS, no dependencies. */
(() => {
  'use strict';

  // ---- Config -------------------------------------------------------------
  const META_PIXEL_ID = '947115568413249';
  const pixelEnabled = /^\d+$/.test(META_PIXEL_ID);
  const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);

  // ---- Meta Pixel ---------------------------------------------------------
  // Define the standard fbq queue now so events are never lost, but only
  // download fbevents.js once the page has loaded and the main thread is idle.
  // This keeps the third-party script out of the LCP/TBT window.
  if (pixelEnabled && !window.fbq) {
    const fbq = (window.fbq = function () {
      fbq.callMethod ? fbq.callMethod.apply(fbq, arguments) : fbq.queue.push(arguments);
    });
    if (!window._fbq) window._fbq = fbq;
    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = '2.0';
    fbq.queue = [];
    // Only send the events below, not Meta's automatic button-click tracking.
    fbq('set', 'autoConfig', false, META_PIXEL_ID);
    fbq('init', META_PIXEL_ID);
    fbq('track', 'PageView');

    const inject = () => {
      const s = document.createElement('script');
      s.async = true;
      s.src = 'https://connect.facebook.net/en_US/fbevents.js';
      document.head.appendChild(s);
    };
    const whenIdle = () => ('requestIdleCallback' in window ? requestIdleCallback(inject, { timeout: 3000 }) : setTimeout(inject, 1500));
    document.readyState === 'complete' ? whenIdle() : addEventListener('load', whenIdle, { once: true });
  }

  const track = (event, params, eventID) => {
    if (typeof window.fbq === 'function') window.fbq('track', event, params, { eventID });
  };

  // ---- Lead forms ---------------------------------------------------------
  // Netlify Forms: each form is registered from the static HTML at deploy time,
  // so every field sent must also exist as an input in index.html.
  const forms = document.querySelectorAll('[data-lead-form]');

  // Accepts "site.com", "www.site.com/", "https://site.com/about".
  const normaliseUrl = (raw) => {
    let v = raw.trim().replace(/\s+/g, '');
    if (!v) return null;
    if (!/^https?:\/\//i.test(v)) v = 'https://' + v;
    try {
      const u = new URL(v);
      if (!u.hostname.includes('.') || u.hostname.endsWith('.')) return null;
      return u.origin + (u.pathname === '/' ? '' : u.pathname.replace(/\/$/, ''));
    } catch {
      return null;
    }
  };

  const setError = (form, input, msg) => {
    const status = form.parentElement.querySelector('.lead__status');
    status.dataset.state = 'error';
    status.textContent = msg;
    if (input) {
      input.setAttribute('aria-invalid', 'true');
      input.focus();
    }
  };

  const clearError = (form) => {
    const status = form.parentElement.querySelector('.lead__status');
    status.textContent = '';
    delete status.dataset.state;
    form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
  };

  const showDone = (focusForm) => {
    forms.forEach((form) => {
      const done = document.createElement('div');
      done.className = 'lead__done';
      done.tabIndex = -1;
      done.innerHTML =
        '<h3>Got it. Your audit is on the way.</h3>' +
        '<p>I\'ll record your video and email it within 48 hours. Keep an eye on your inbox (and your spam folder, just in case).</p>';
      form.replaceWith(done);
      if (form === focusForm) done.focus();
    });
  };

  forms.forEach((form) => {
    const urlInput = form.querySelector('[name="site_url"]');
    const emailInput = form.querySelector('[name="email"]');
    const button = form.querySelector('button[type="submit"]');

    const label = form.querySelector('[data-btn-label]');

    form.addEventListener('input', () => clearError(form));

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearError(form);

      // Honeypot: bots fill hidden fields. Pretend it worked.
      if (form.querySelector('[name="bot-field"]').value) return showDone(form);

      const siteUrl = normaliseUrl(urlInput.value);
      if (!siteUrl) return setError(form, urlInput, 'Please enter your website address, like yourbusiness.com');

      // Step 1 asks only for the website. The email question shows after that.
      if (!form.classList.contains('has-url')) {
        form.classList.add('has-url');
        label.textContent = 'Send my free audit';
        emailInput.focus();
        return;
      }
      if (!emailInput.value.trim() || !emailInput.checkValidity()) return setError(form, emailInput, 'Please enter a valid email address.');

      const eventID = (crypto.randomUUID && crypto.randomUUID()) || String(Date.now()) + Math.random().toString(16).slice(2);
      const data = new FormData(form);
      data.set('form-name', form.getAttribute('name')); // tells Netlify which form this is
      data.set('site_url', siteUrl);
      data.set('email', emailInput.value.trim());
      data.set('event_id', eventID); // kept for Conversions API dedup later
      data.set('subject', 'Website review request: ' + new URL(siteUrl).hostname);

      button.setAttribute('aria-busy', 'true');
      button.disabled = true;

      try {
        if (isLocal) {
          console.warn('[lead] Netlify Forms only runs on Netlify: simulating success locally.', Object.fromEntries(data));
        } else {
          const res = await fetch('/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams(data).toString(),
          });
          if (!res.ok) throw new Error('Form submit failed: ' + res.status);
        }
        track('Lead', { content_name: 'Free website audit', content_category: data.get('source') }, eventID);
        showDone(form);
      } catch (err) {
        button.removeAttribute('aria-busy');
        button.disabled = false;
        setError(form, null, 'That didn\'t send. Please try again, or email me directly.');
        console.error('[lead]', err);
      }
    });
  });

  // ---- Score ring climbs as each check scrolls into view --------------------
  const ring = document.querySelector('[data-score-ring]');
  const checks = document.querySelectorAll('.check[data-score]');
  if (ring && checks.length && 'IntersectionObserver' in window) {
    const num = ring.querySelector('.ring__num');
    const colour = (s) => (s >= 90 ? 'var(--green)' : s >= 50 ? 'var(--amber)' : 'var(--red)');
    const set = (s) => {
      ring.style.setProperty('--score', s);
      ring.style.setProperty('--ring', colour(s));
      num.textContent = s;
    };
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) set(Number(entry.target.dataset.score));
        });
      },
      { rootMargin: '-40% 0px -50% 0px' }
    );
    checks.forEach((c) => io.observe(c));
  }

  // ---- Video facade: load the video only when asked ------------------------
  document.querySelectorAll('[data-video-facade]').forEach((wrap) => {
    const btn = wrap.querySelector('button');
    btn.addEventListener('click', () => {
      const video = document.createElement('video');
      video.src = wrap.dataset.src;
      video.controls = true;
      video.autoplay = true;
      video.playsInline = true;
      if (wrap.dataset.poster) video.poster = wrap.dataset.poster;
      btn.replaceWith(video);
      video.focus();
    });
  });
})();
