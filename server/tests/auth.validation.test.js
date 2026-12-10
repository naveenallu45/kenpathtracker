/**
 * Unit-style checks for auth request validation messages.
 * Full HTTP integration tests need a running Postgres instance
 * (see README — npm run test:integration when DB is available).
 */
const bcrypt = require('bcrypt');

describe('password hashing', () => {
  test('bcrypt hashes are not plain text and verify correctly', async () => {
    const plain = 'Demo1234';
    const hash = await bcrypt.hash(plain, 10);
    expect(hash).not.toBe(plain);
    expect(hash.startsWith('$2')).toBe(true);
    expect(await bcrypt.compare(plain, hash)).toBe(true);
    expect(await bcrypt.compare('wrong', hash)).toBe(false);
  });
});
