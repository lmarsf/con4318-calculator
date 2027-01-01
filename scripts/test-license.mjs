import assert from 'node:assert/strict';
import {
  VALID_SCOPES,
  computeChecksum,
  verifyLicenseKey,
} from '../src/shared/license-core.js';

// 1. Every subject scope must be present
for (const scope of ['PROG1', 'CON4318', '4342P1', '4342P6', '4342P7', 'CON4342', '4334P2A', 'CON4334', '4388P1', 'CON4388', 'ALL']) {
  assert.ok(VALID_SCOPES.includes(scope), `Missing scope: ${scope}`);
}

// 2. Round-trip checksum verification across all 4 subjects
const sampleCodes = ['A2B3', '9K7M', 'XY45', 'PQ89'];
for (const scope of ['PROG1', '4342P6', '4334P2A', '4388P1', 'CON4388', 'ALL']) {
  for (const code of sampleCodes) {
    const chk = computeChecksum(scope, code);
    assert.equal(chk.length, 4);
    const key = `EC-${scope}-${code}-${chk}`;
    const res = verifyLicenseKey(key);
    assert.equal(res.valid, true, `Failed valid key ${key}: ${res.reason}`);
    assert.equal(res.scope, scope);
  }
}

// 3. Reject tampered / invalid keys
assert.equal(verifyLicenseKey('EC-4388P1-A2B3-ZZZZ').valid, false);
assert.equal(verifyLicenseKey('EC-FAKE-A2B3-A2B3').valid, false);
assert.equal(verifyLicenseKey('BAD-KEY').valid, false);
assert.equal(verifyLicenseKey('').valid, false);

console.log('PASS: All license checksum & multi-subject scope tests passed!');
