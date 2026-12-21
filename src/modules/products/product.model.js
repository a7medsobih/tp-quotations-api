import mongoose from "mongoose";
const schema = new mongoose.Schema(
  {
    nameAr: { type: String, trim: true },
    nameEn: { type: String, trim: true },
    manufacturer: { type: String, trim: true, required: true },
    defaultPrice: { type: Number, min: 0, required: true },
  },
  { timestamps: true },
);
schema.index({ nameAr: 1 });
schema.index({ nameEn: 1 });
schema.index({ manufacturer: 1 });
export default mongoose.model("Product", schema);
