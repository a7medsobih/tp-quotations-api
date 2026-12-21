import { Router } from "express";
import requireAuth from "../../middlewares/require-auth.js";
import { searchCustomers } from "./customer.controller.js";
const r = Router();
r.use(requireAuth);
r.get("/", searchCustomers);
export default r;
