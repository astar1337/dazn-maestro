import { faker } from '@faker-js/faker';

export type Credentials = { email: string; password: string };

// Toolshop's own seeded accounts, published in its README: not secrets.
// Rule: never use these for wrong-password tests. 3 failures lock a customer account
// (HTTP 423) for every other test until the DB is re-seeded. Use a fresh user instead.
export const users = {
  admin: { email: 'admin@practicesoftwaretesting.com', password: 'welcome01' },
  customer: { email: 'customer@practicesoftwaretesting.com', password: 'welcome01' },
  customer2: { email: 'customer2@practicesoftwaretesting.com', password: 'welcome01' },
} satisfies Record<string, Credentials>;

export type NewCustomer = Credentials & {
  first_name: string;
  last_name: string;
  dob: string;
};

// A brand-new customer per call, so tests never share (or lock) an account.
// The API demands 8+ chars, upper + lower case, a number, a symbol, and a password
// that is not in a known breach list, so faker's random string plus a fixed tail.
export function buildCustomer(overrides: Partial<NewCustomer> = {}): NewCustomer {
  const first = faker.person.firstName();
  const last = faker.person.lastName().slice(0, 20);
  return {
    first_name: first,
    last_name: last,
    dob: faker.date.birthdate({ mode: 'age', min: 20, max: 60 }).toISOString().slice(0, 10),
    email: `pw.${faker.string.alphanumeric(10).toLowerCase()}@example.test`,
    password: `${faker.internet.password({ length: 14 })}aA1!`,
    ...overrides,
  };
}
