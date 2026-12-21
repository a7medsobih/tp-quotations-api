import mongoose from "mongoose";
const schema = new mongoose.Schema(
  {
    companyNameAr: { type: String, trim: true },
    companyNameEn: { type: String, trim: true },
    contactName: { type: String, trim: true },
    phone: { type: String, trim: true },
  },
  { timestamps: true },
);
schema.index({ companyNameAr: 1 });
schema.index({ companyNameEn: 1 });
schema.index({ phone: 1 });
export default mongoose.model("Customer", schema);
