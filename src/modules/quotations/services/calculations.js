export const toMinor = (value) => {
  const invalid = (code) => Object.assign(new Error(code), { status: 400, code });
  if (!Number.isFinite(value) || value < 0) throw invalid("INVALID_AMOUNT");
  const source = String(value);
  if (!/^\d+(\.\d{1,2})?$/.test(source)) throw invalid("INVALID_AMOUNT_PRECISION");
  const [whole, fraction = ""] = source.split(".");
  const minor = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(minor)) throw invalid("AMOUNT_TOO_LARGE");
  return minor;
};

export const fromMinor = (value) => Number((value / 100).toFixed(2));

export function calculate(items) {
  const invalid = (code) => Object.assign(new Error(code), { status: 400, code });
  if (!Array.isArray(items) || !items.length) throw invalid("ITEM_REQUIRED");
  const lines = items.map((item) => {
    const quantity = toMinor(item.quantity);
    const price = toMinor(item.unitPrice);
    if (quantity % 100 !== 0) throw invalid("INVALID_QUANTITY");
    return { ...item, lineTotal: fromMinor((quantity * price) / 100) };
  });
  const subtotalMinor = lines.reduce((sum, item) => sum + toMinor(item.lineTotal), 0);
  const vatMinor = Math.round((subtotalMinor * 14) / 100);
  return {
    items: lines,
    subtotal: fromMinor(subtotalMinor),
    vatRate: 14,
    vatAmount: fromMinor(vatMinor),
    grandTotal: fromMinor(subtotalMinor + vatMinor),
  };
}
