import Customer from "./customer.model.js";
import { searchSchema } from "../quotations/quotation.schema.js";
export async function searchCustomers(req, res, next) {
  try {
    const q = searchSchema.parse(req.query).q;
    if (!q) return res.json({ success: true, data: [] });
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const data = await Customer.find({
      $or: [
        { companyNameAr: new RegExp(escaped, "i") },
        { companyNameEn: new RegExp(escaped, "i") },
        { contactName: new RegExp(escaped, "i") },
        { phone: new RegExp(escaped, "i") },
      ],
    })
      .sort({ companyNameEn: 1, companyNameAr: 1 })
      .limit(10)
      .select("companyNameAr companyNameEn contactName phone")
      .lean();
    res.json({ success: true, data });
  } catch (e) {
    next(e);
  }
}
