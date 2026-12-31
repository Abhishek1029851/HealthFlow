import { Router } from "express";
import { listSpecializationsController } from "../controllers/specialization.controller.js";

const specializationRouter = Router();

specializationRouter.get("/", listSpecializationsController);

export default specializationRouter;
