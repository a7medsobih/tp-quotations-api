import Quotation from "./models/quotation.model.js";
import { createSchema, idSchema, listSchema } from "./quotation.schema.js";
import {
    createQuotation,
    updateQuotation,
    fail,
} from "./services/quotation.service.js";
const parse = (schema, value) => {
    const p = schema.safeParse(value);
    if (!p.success)
        throw Object.assign(new Error("Invalid request data"), {
            status: 400,
            details: p.error.flatten(),
        });
    return p.data;
};
export async function create(req, res, next) {
    try {
        const q = await createQuotation(parse(createSchema, req.body));
        res.status(201).json({ success: true, data: q });
    } catch (e) {
        next(e);
    }
}
export async function update(req, res, next) {
    try {
        const { id } = parse(idSchema, req.params);
        const q = await updateQuotation(id, parse(createSchema, req.body));
        res.json({ success: true, data: q });
    } catch (e) {
        next(e);
    }
}
export async function getOne(req, res, next) {
    try {
        const { id } = parse(idSchema, req.params);
        const q = await Quotation.findById(id).lean();
        if (!q) throw fail("Quotation not found", 404);
        res.json({ success: true, data: q });
    } catch (e) {
        next(e);
    }
}
export async function list(req, res, next) {
    try {
        const f = parse(listSchema, req.query),
            filter = {};
        if (f.from || f.to)
            filter.issueDate = {
                ...(f.from ? { $gte: f.from } : {}),
                ...(f.to ? { $lte: f.to } : {}),
            };
        if (f.q)
            filter.quotationNumber = new RegExp(
                f.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
                "i",
            );
        const [data, total] = await Promise.all([
            Quotation.find(filter)
                .sort({ issueDate: -1, quotationNumber: -1 })
                .skip((f.page - 1) * f.limit)
                .limit(f.limit)
                .lean(),
            Quotation.countDocuments(filter),
        ]);
        res.json({
            success: true,
            data,
            meta: {
                page: f.page,
                limit: f.limit,
                total,
                pages: Math.ceil(total / f.limit),
            },
        });
    } catch (e) {
        next(e);
    }
}
