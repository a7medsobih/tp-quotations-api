import mongoose from "mongoose";
const schema = new mongoose.Schema(
  { _id: { type: String }, value: { type: Number, default: 0 } },
  { versionKey: false },
);
export default mongoose.model("QuotationCounter", schema);
