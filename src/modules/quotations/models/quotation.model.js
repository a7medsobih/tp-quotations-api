import mongoose from "mongoose";
const itemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    snapshot: { nameAr: String, nameEn: String, manufacturer: String },
    quantity: { type: Number, min: 0, required: true },
    unit: { type: String, trim: true, required: true },
    unitPrice: { type: Number, min: 0, required: true },
    lineTotal: { type: Number, required: true },
  },
  { _id: false },
);
const schema = new mongoose.Schema(
  {
    quotationNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    issueDate: { type: Date, required: true, index: true },
    validUntil: { type: Date, required: true },
    language: { type: String, enum: ["ar", "en"], required: true },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
      index: true,
    },
    customerSnapshot: {
      companyNameAr: String,
      companyNameEn: String,
      contactName: String,
      phone: String,
    },
    items: { type: [itemSchema], validate: (v) => v.length > 0 },
    subtotal: { type: Number, required: true },
    vatRate: { type: Number, default: 14 },
    vatAmount: { type: Number, required: true },
    grandTotal: { type: Number, required: true },
    currency: { type: String, default: "EGP" },
    terms: { type: mongoose.Schema.Types.Mixed, default: {} },
    notes: { type: String, default: "" },
    pdf: {
      url: String,
      publicId: String,
      generatedAt: Date,
    },
  },
  { timestamps: true },
);
schema.index({ "items.productId": 1 });
schema.index({ customerId: 1, issueDate: -1 });
schema.index({ issueDate: -1, quotationNumber: 1 });
export default mongoose.model("Quotation", schema);
