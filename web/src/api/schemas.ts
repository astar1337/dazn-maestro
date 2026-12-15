import { z } from 'zod';

// Response contracts, written from Toolshop's OpenAPI spec (http://localhost:8091/api/documentation).
// `Schema.parse(body)` throws with a readable diff when the API breaks the contract,
// and gives you a typed object back, so tests get autocomplete instead of `any`.
//
// z.object() ignores extra fields: a new field in the API doesn't fail us, a missing or retyped one does.
// Use z.strictObject() where you want "nothing more, nothing less".

export const TokenSchema = z.object({
  access_token: z.string().min(20),
  token_type: z.literal('bearer'),
  expires_in: z.number().int().positive(),
});
export type Token = z.infer<typeof TokenSchema>;

export const ErrorSchema = z.object({ error: z.string() });

export const UserSchema = z.object({
  id: z.string(),
  first_name: z.string(),
  last_name: z.string(),
  email: z.email(),
});
export type User = z.infer<typeof UserSchema>;

const Ref = z.object({ id: z.string(), name: z.string() });

export const ProductSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  description: z.string(),
  price: z.number().positive(),
  is_location_offer: z.boolean(),
  is_rental: z.boolean(),
  brand: Ref,
  category: Ref,
});
export type Product = z.infer<typeof ProductSchema>;

// Laravel's paginator, wrapped around any item schema: Page(ProductSchema)
export const Page = <T extends z.ZodType>(item: T) =>
  z.object({
    current_page: z.number().int().positive(),
    data: z.array(item),
    per_page: z.number().int().positive(),
    total: z.number().int().nonnegative(),
    last_page: z.number().int().positive(),
  });
