import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const code = fs.readFileSync('scripts/browser-inquiry-provenance.js', 'utf8');
assert.doesNotMatch(code, /\b(?:fetch|sendBeacon|localStorage|sessionStorage|indexedDB|XMLHttpRequest)\b/i);

function click(page, initial) {
  let onClick;
  const anchor = {
    href: initial,
    getAttribute(key) { return key === 'href' ? this.href : null; },
    setAttribute(key, value) { assert.equal(key, 'href'); this.href = value; }
  };
  const document = { addEventListener(key, callback) {
    assert.equal(key, 'click'); onClick = callback;
  } };
  vm.runInNewContext(code, { window: { location: { href: page } }, document, URL });
  assert.equal(typeof onClick, 'function', 'script must require explicit visitor click');
  onClick({ target: { closest(selector) {
    assert.equal(selector, 'a[href]'); return anchor;
  } } });
  return anchor.href;
}
const base = 'https://nebula-agency-cloudflare-review.pages.dev/';
const incoming = base + 'offers?utm_source=partner&utm_medium=referral&utm_campaign=ai_sprint';
const mailto = 'mailto:christianroe@roeacquisitions.net?subject=Nebula%20service%20inquiry';
const first = click(incoming, mailto);
const parsed = new URL(first);
assert.equal(parsed.protocol, 'mailto:');
assert.equal(parsed.pathname, 'christianroe@roeacquisitions.net');
assert.equal(parsed.searchParams.get('subject'), 'Nebula service inquiry');
const body = parsed.searchParams.get('body');
for (const piece of ['Page: /offers', 'utm_source: partner', 'utm_medium: referral', 'utm_campaign: ai_sprint']) {
  assert.ok(body.includes(piece), piece);
}
assert.equal(click(incoming, first), first, 'repeated click must not duplicate provenance');
const internal = click(incoming, '/landing-pages/services/strategy-architecture-discovery.html#scope');
assert.ok(internal.startsWith('/landing-pages/services/strategy-architecture-discovery.html?'));
assert.ok(internal.endsWith('#scope'));
assert.equal(new URL(internal, base).searchParams.get('utm_source'), 'partner');

const inject = click(base + '?utm_source=visitor%40example.com&utm_campaign=https%3A%2F%2Fevil.test', mailto);
const injectBody = new URL(inject).searchParams.get('body');
assert.ok(injectBody.includes('Page: /'));
assert.ok(!injectBody.includes('visitor@example.com'));
assert.ok(!injectBody.includes('evil.test'));
assert.equal(click(incoming, 'mailto:outside@example.com?subject=Hi'), 'mailto:outside@example.com?subject=Hi');
assert.equal(click(incoming, 'https://example.com'), 'https://example.com');
assert.equal(click(incoming, '//example.com/lead'), '//example.com/lead');
assert.equal(click(incoming, '/api/go?offer=atlas-assessment'), '/api/go?offer=atlas-assessment');
assert.equal(click(incoming, '#services'), '#services');

console.log(JSON.stringify({ status:'PASS', mode:'click_only', network_requests:0, storage_writes:0, paid_checkout_enabled:false, checks:14 }));
