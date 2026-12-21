import test from "node:test";import assert from "node:assert/strict";import {calculate,toMinor,fromMinor} from "../src/modules/quotations/services/calculations.js";import {resolveTerms} from "../src/modules/quotations/services/terms.js";
test("calculations use integer minor units and fixed VAT",()=>{const r=calculate([{quantity:3,unitPrice:0.1},{quantity:2,unitPrice:1.25}]);assert.equal(r.items[0].lineTotal,0.3);assert.equal(r.subtotal,2.8);assert.equal(r.vatAmount,0.39);assert.equal(r.grandTotal,3.19)});
test("rejects monetary precision beyond cents",()=>assert.throws(()=>toMinor(1.234)));
test("localized defaults preserve explicit custom terms on language change",()=>{const old=resolveTerms("ar",{warranty:{value:"custom clause",source:"custom"}});assert.equal(old.warranty.value,"custom clause");assert.equal(resolveTerms("en",{warranty:old.warranty}).warranty.value,"custom clause")});
test("round trip cents",()=>assert.equal(fromMinor(toMinor(123.45)),123.45));

