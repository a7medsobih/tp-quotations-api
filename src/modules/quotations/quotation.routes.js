import { Router } from "express";
import requireAuth from "../../middlewares/require-auth.js";
import {
  create,
  update,
  getOne,
  list,
  generatePdf,
} from "./quotation.controller.js";
const r = Router();
r.use(requireAuth);
r.get("/", list);
r.post("/", create);
r.post("/:id/pdf", generatePdf);
r.get("/:id", getOne);
r.patch("/:id", update);
export default r;
