// Privacy-minimal, opt-in inquiry provenance for static review pages.
// No cookies, storage, analytics endpoint, fingerprinting, or automatic network call.
// Attribution is added only when a visitor activates an existing inquiry email link.
(() => {
  'use strict';
  const keys = ['utm_source', 'utm_medium', 'utm_campaign'];
  const permittedRecipient = 'christianroe@roeacquisitions.net';
  const current = new URL(window.location.href);
  const valid = value =>
    typeof value === 'string' && value.length >= 1 && value.length <= 64 &&
    /^[A-Za-z0-9_-]+$/.test(value);
  const tags = Object.fromEntries(
    keys.map(key => [key, current.searchParams.get(key)]).filter(([, value]) => valid(value))
  );
  document.addEventListener('click', event => {
    const link = event.target?.closest?.('a[href]');
    if (!link) return;
    const href = link.getAttribute('href');
    if (typeof href !== 'string') return;
    if (/^mailto:/i.test(href)) {
      const mail = new URL(href);
      if (mail.pathname.toLowerCase() !== permittedRecipient || mail.searchParams.has('bcc')) return;
      const original = mail.searchParams.get('body') || '';
      if (original.includes('--- Nebula inquiry source ---')) return;
      const source = [
        '--- Nebula inquiry source ---',
        'Page: ' + current.pathname,
        ...keys.filter(key => tags[key]).map(key => key + ': ' + tags[key]),
        '--- End source ---'
      ].join('\n');
      mail.searchParams.set('body', [original, source].filter(Boolean).join('\n\n'));
      link.setAttribute('href', mail.toString());
      return;
    }
    // Pass sanitized campaign tags only between same-site pages, not APIs.
    // This is navigation, not a tracking request.
    if (!href.startsWith('/') || href.startsWith('//') || !Object.keys(tags).length) return;
    const target = new URL(href, current.origin);
    if (target.origin !== current.origin || target.pathname.startsWith('/api/')) return;
    for (const key of keys) if (tags[key] && !target.searchParams.has(key)) {
      target.searchParams.set(key, tags[key]);
    }
    link.setAttribute('href', target.pathname + target.search + target.hash);
  });
})();
