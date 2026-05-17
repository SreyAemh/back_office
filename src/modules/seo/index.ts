import { Router } from "express";
import {authenticateToken} from "../../core/middlewares/auth";
import {authorizeRoles} from "../../core/middlewares/role.middleware";
import {Role} from "../../core/constants/role";
import domainUserRoute from "./routes/domainUser.route";
import domainEmailRoute from "./routes/domainEmail.route";
import subdomainRoute from "./routes/subdomain.route";
import protocolRoute from "./routes/protocol.route";
import domainRoute from "./routes/domain.route";
import pageRoute from "./routes/page.route";
import backLinkTypeRoute from "./routes/backLinkType.route";
import vendorRoute from "./routes/vendor.route";
import backLinkRoute from "./routes/backLink.route";
import articleRoute from "./routes/article.route";
import auditRoute from "./routes/audit.route";
import linkRelAttributeRoute from "./routes/linkRelAttribute.route";
import orderRoute from "./routes/order.route";
import uploadBackLinksFileRoute from "./routes/backLinkFileUpload.route";
import uploadArticlesFileRoute from "./routes/articlesFileUpload.route";
import creditRoute from "./routes/credit.route";

const seoRouter = Router();

const role = authorizeRoles(Role.MANAGER, Role.ADMIN, Role.EXEC_SEO, Role.LEAD_SEO, Role.LEAD_DEV);

seoRouter.use("/domain-user", authenticateToken, role, domainUserRoute);
seoRouter.use("/domain-email", authenticateToken, role, domainEmailRoute);
seoRouter.use("/sub-domain", authenticateToken, role, subdomainRoute);
seoRouter.use("/protocol", authenticateToken, role, protocolRoute)
seoRouter.use("/domain", authenticateToken, role, domainRoute);
seoRouter.use("/page", authenticateToken, role, pageRoute);
seoRouter.use("/back-link-type", authenticateToken, role, backLinkTypeRoute);
seoRouter.use("/vendor", authenticateToken, role, vendorRoute);
seoRouter.use("/back-link", authenticateToken, role, backLinkRoute);
seoRouter.use("/article", authenticateToken, role, articleRoute);
seoRouter.use("/audit", authenticateToken, role, auditRoute);
seoRouter.use("/link-rel-attribute", authenticateToken, role, linkRelAttributeRoute);
seoRouter.use("/order",authenticateToken, role, orderRoute);
seoRouter.use("/back-link", authenticateToken, role, uploadBackLinksFileRoute);
seoRouter.use("/article", authenticateToken, role, uploadArticlesFileRoute);
seoRouter.use("/credit", authenticateToken, role, creditRoute);

export const basePath = '/seo';
export const router = seoRouter;
