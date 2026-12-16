#!/usr/bin/env node
// "npm start" and the e2e tests use the same production server as Docker (server/index.mjs).
import { start } from '../server/index.mjs';

start().catch((err) => {
  console.error(err?.message || err);
  process.exit(1);
});
