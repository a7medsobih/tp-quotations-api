import { z } from "zod";
const text = z.string().trim().min(1).max(300);
const newProduct = z
  .object({
    nameAr: z.string().trim().max(200).optional(),
    nameEn: z.string().trim().max(200).optional(),
    manufacturer: text,
    defaultPrice: z.number().nonnegative(),
  })
  .refine((x) => x.nameAr || x.nameEn);
const customer = z
  .object({
    companyNameAr: z.string().trim().max(200).optional(),
    companyNameEn: z.string().trim().max(200).optional(),
    contactName: z.string().trim().max(200).optional(),
    phone: z.string().trim().max(50).optional(),
  })
  .refine((x) => x.companyNameAr || x.companyNameEn);
const item = z
  .object({
    productId: z
      .string()
      .regex(/^[a-f\d]{24}$/i)
      .optional(),
    product: newProduct.optional(),
    quantity: z.number().int().positive(),
    unit: text,
    unitPrice: z.number().nonnegative(),
  })
  .refine((x) => Boolean(x.productId) || Boolean(x.product));
export const createSchema = z
  .object({
    language: z.enum(["ar", "en"]),
    issueDate: z.coerce.date().optional(),
    validUntil: z.coerce.date().optional(),
    customerId: z
      .string()
      .regex(/^[a-f\d]{24}$/i)
      .optional(),
    customer: customer.optional(),
    items: z.array(item).min(1),
    currency: z.string().length(3).optional(),
    terms: z.record(z.string(), z.unknown()).optional(),
    notes: z.string().max(5000).optional(),
  })
  .refine((x) => Boolean(x.customerId) || Boolean(x.customer));
export const idSchema = z.object({ id: z.string().regex(/^[a-f\d]{24}$/i) });
export const searchSchema = z.object({
  q: z.string().trim().max(100).optional(),
});
export const listSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  q: z.string().trim().max(100).optional(),
});
