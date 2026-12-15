// Where Toolshop runs. Defaults match ./toolshop.sh up; override to point at another copy.
export const WEB_URL = process.env.WEB_URL ?? 'http://localhost:4200';
export const API_URL = process.env.API_URL ?? 'http://localhost:8091';

// Saved logged-in browser state, written by tests/setup/auth.setup.ts
export const AUTH_FILE = {
  customer: '.auth/customer.json',
} as const;
