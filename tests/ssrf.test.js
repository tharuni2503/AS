'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { assertSafeUrl, isPrivateIP, isBlockedHostname } = require('../server/url-safety');

test('blocks localhost and local hostnames', () => {
  assert.equal(isBlockedHostname('localhost'), true);
  assert.equal(isBlockedHostname('metadata.google.internal'), true);
  assert.equal(isBlockedHostname('foo.local'), true);
  assert.equal(isBlockedHostname('service.internal'), true);
  assert.equal(isBlockedHostname('example.com'), false);
});

test('detects private/reserved IPv4 and IPv6', () => {
  ['127.0.0.1','10.0.0.1','172.16.0.1','192.168.1.2','169.254.169.254','100.64.0.1','0.0.0.0','224.0.0.1','255.255.255.255'].forEach((ip) => {
    assert.equal(isPrivateIP(ip), true, ip);
  });
  ['::1','::','fe80::1','fd00::1','fc00::1','::ffff:127.0.0.1','[::1]'].forEach((ip) => {
    assert.equal(isPrivateIP(ip), true, ip);
  });
  assert.equal(isPrivateIP('8.8.8.8'), false);
  assert.equal(isPrivateIP('2001:4860:4860::8888'), false);
});

test('assertSafeUrl rejects bad protocols, credentials, and literal private IPs', async () => {
  const bad = [
    'file:///etc/passwd',
    'ftp://example.com/file',
    'http://user:pass@example.com/',
    'http://127.0.0.1/',
    'http://169.254.169.254/latest/meta-data/',
    'http://[::1]/',
    'http://localhost/admin',
  ];
  for (const url of bad) {
    await assert.rejects(() => assertSafeUrl(url), /not allowed|Only http\/https|Invalid URL|credentials/i, url);
  }
});

test('assertSafeUrl rejects hostnames that resolve to private IPs (DNS rebinding guard)', async () => {
  const lookup = async () => [{ address: '10.0.0.5', family: 4 }];
  await assert.rejects(() => assertSafeUrl('https://example.com/article', { lookup }), /not allowed/i);
});

test('assertSafeUrl allows public hostname when DNS resolves to public IP', async () => {
  const lookup = async () => [{ address: '93.184.216.34', family: 4 }];
  const out = await assertSafeUrl('https://example.com/article', { lookup });
  assert.equal(out.url.hostname, 'example.com');
  assert.deepEqual(out.addresses, ['93.184.216.34']);
});
