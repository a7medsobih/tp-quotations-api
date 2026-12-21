import { Router } from "express";
import requireAuth from "../../middlewares/require-auth.js";
import { searchProducts } from "./product.controller.js";
const r = Router();
r.use(requireAuth);
r.get("/", searchProducts);
export default r;
