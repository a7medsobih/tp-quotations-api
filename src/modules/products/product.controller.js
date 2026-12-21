import Product from "./product.model.js";
import { searchSchema } from "../quotations/quotation.schema.js";
export async function searchProducts(req, res, next) {
  try {
    const q = searchSchema.parse(req.query).q;
    if (!q) return res.json({ success: true, data: [] });
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const data = await Product.find({
      $or: [
        { nameAr: new RegExp(escaped, "i") },
        { nameEn: new RegExp(escaped, "i") },
        { manufacturer: new RegExp(escaped, "i") },
      ],
    })
      .sort({ nameEn: 1, nameAr: 1 })
      .limit(10)
      .select("nameAr nameEn manufacturer defaultPrice")
      .lean();
    res.json({ success: true, data });
  } catch (e) {
    next(e);
  }
}
