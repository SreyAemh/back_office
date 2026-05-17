import { Router } from "express";
import coreRouter from "./core";
import * as user from "./modules/user";
import * as crm from "./modules/crm";
import * as seo from "./modules/seo";

const router = Router();

router.use(coreRouter);
router.use(user.router);
router.use(crm.basePath, crm.router);
router.use(seo.basePath, seo.router);

export default router;
