const test = require('node:test');
const assert = require('node:assert/strict');
const { configuredDatabaseUrl } = require('../db');

test('preview uses only STAGING_DATABASE_URL and never falls back to production', () => {
  const previous = {
    VERCEL_ENV: process.env.VERCEL_ENV,
    DATABASE_URL: process.env.DATABASE_URL,
    STAGING_DATABASE_URL: process.env.STAGING_DATABASE_URL
  };
  try {
    process.env.VERCEL_ENV = 'preview';
    process.env.DATABASE_URL = 'postgres://production.invalid/db';
    process.env.STAGING_DATABASE_URL = 'postgres://staging.invalid/db';
    assert.equal(configuredDatabaseUrl(), 'postgres://staging.invalid/db');

    delete process.env.STAGING_DATABASE_URL;
    assert.equal(configuredDatabaseUrl(), '');

    process.env.VERCEL_ENV = 'production';
    process.env.STAGING_DATABASE_URL = 'postgres://staging.invalid/db';
    assert.equal(configuredDatabaseUrl(), 'postgres://production.invalid/db');

    delete process.env.VERCEL_ENV;
    assert.equal(configuredDatabaseUrl(), 'postgres://production.invalid/db');
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});
