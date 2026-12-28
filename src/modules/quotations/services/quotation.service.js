import Product from "../../products/product.model.js";
import Customer from "../../customers/customer.model.js";
import Quotation from "../models/quotation.model.js";
import { calculate } from "./calculations.js";
import { nextQuotationNumber } from "./numbering.js";

const fail = (code, status) => Object.assign(new Error(code), { status, code });
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const resolveCustomer = async (input, session) => {
  if (input.customerId) {
    const customer = await Customer.findById(input.customerId).session(session);
    if (!customer) throw fail("CUSTOMER_NOT_FOUND", 404);
    return customer;
  }
  const data = input.customer;
  const key = data.companyNameEn || data.companyNameAr;
  const query = data.companyNameEn
    ? { companyNameEn: new RegExp(`^${escapeRegex(key)}$`, "i") }
    : { companyNameAr: new RegExp(`^${escapeRegex(key)}$`, "i") };
  let customer = await Customer.findOne(query).session(session);
  if (!customer)
    customer = (await Customer.create([{ ...data }], { session }))[0];
  return customer;
};
async function build(input, session) {
  const customer = await resolveCustomer(input, session);
  const items = [];
  for (const row of input.items) {
    let product;
    if (row.productId) {
      product = await Product.findById(row.productId).session(session);
      if (!product) throw fail("PRODUCT_NOT_FOUND", 404);
    } else {
      const data = row.product;
      const key = data.nameEn || data.nameAr;
      const query = data.nameEn
        ? {
            nameEn: new RegExp(`^${escapeRegex(key)}$`, "i"),
            manufacturer: new RegExp(
              `^${escapeRegex(data.manufacturer)}$`,
              "i",
            ),
          }
        : {
            nameAr: new RegExp(`^${escapeRegex(key)}$`, "i"),
            manufacturer: new RegExp(
              `^${escapeRegex(data.manufacturer)}$`,
              "i",
            ),
          };
      product = await Product.findOne(query).session(session);
      if (!product)
        product = (await Product.create([{ ...data }], { session }))[0];
    }
    items.push({
      productId: product._id,
      snapshot: {
        nameAr: product.nameAr,
        nameEn: product.nameEn,
        manufacturer: product.manufacturer,
      },
      quantity: row.quantity,
      unit: row.unit,
      unitPrice: row.unitPrice,
    });
  }
  const totals = calculate(items);
  const issueDate = input.issueDate || new Date();
  return {
    customer,
    items: totals.items,
    ...totals,
    issueDate,
    validUntil: input.validUntil || new Date(issueDate.getTime() + 7 * 864e5),
    language: input.language,
    currency: input.currency || "EGP",
    terms: input.terms || {},
    notes: input.notes || "",
  };
}
const customerSnapshot = (data) => ({
  companyNameAr: data.customer.companyNameAr,
  companyNameEn: data.customer.companyNameEn,
  contactName: data.customer.contactName,
  phone: data.customer.phone,
});
export async function createQuotation(input) {
  const startedAt = Date.now();
  const session = await Quotation.startSession();
  let result;
  try {
    await session.withTransaction(async () => {
      const data = await build(input, session);
      const quotationNumber = await nextQuotationNumber(
        session,
        data.issueDate,
      );
      [result] = await Quotation.create(
        [
          {
            ...data,
            customerId: data.customer._id,
            customerSnapshot: customerSnapshot(data),
            quotationNumber,
          },
        ],
        { session },
      );
    });
  } finally {
    await session.endSession();
  }
  const quotation = await Quotation.findById(result._id).lean();
  console.info(JSON.stringify({ event: "quotation.create", dbMs: Date.now() - startedAt }));
  return quotation;
}
export async function updateQuotation(id, input) {
  const current = await Quotation.findById(id);
  if (!current) throw fail("QUOTATION_NOT_FOUND", 404);
  const data = await build(input, null);
  Object.assign(current, data, {
    customerId: data.customer._id,
    customerSnapshot: customerSnapshot(data),
  });
  return current.save();
}
export { fail };
