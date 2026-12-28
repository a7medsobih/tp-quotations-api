import Counter from "../models/quotation-counter.model.js";
import Quotation from "../models/quotation.model.js";

export async function nextQuotationNumber(session, date = new Date()) {
  const year = date.getUTCFullYear();
  const [existing] = await Quotation.aggregate([
    { $match: { quotationNumber: { $regex: `^TP-${year}-[0-9]+$` } } },
    {
      $group: {
        _id: null,
        maximum: {
          $max: {
            $convert: {
              input: {
                $arrayElemAt: [{ $split: ["$quotationNumber", "-"] }, 2],
              },
              to: "long",
              onError: 0,
              onNull: 0,
            },
          },
        },
      },
    },
  ]).session(session);
  const row = await Counter.findOneAndUpdate(
    { _id: String(year) },
    [
      {
        $set: {
          value: {
            $add: [
              { $max: [{ $ifNull: ["$value", 0] }, existing?.maximum || 0] },
              1,
            ],
          },
        },
      },
    ],
    { upsert: true, returnDocument: "after", session, updatePipeline: true },
  );
  return `TP-${year}-${String(row.value).padStart(3, "0")}`;
}
