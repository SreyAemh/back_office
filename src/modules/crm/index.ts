// src/routes/index.ts
import { Router } from "express";
import { authenticateToken } from "../../core/middlewares/auth";
import { authorizeRoles } from "../../core/middlewares/role.middleware";
import { Role } from "../../core/constants/role";
import contactRoute from "./routes/contact.routes";
import caseRoute from "./routes/case.route";
import callLogRoute from "./routes/callLog.route";
import aliasRoute from "./routes/alias.route";
import contactCsvRoute from "./routes/contact.csv.route";
import depositRoute from "./routes/deposit.route";
import contactPointRoute from "./routes/contactPoint.route";
import contactChannelRoute from "./routes/contactChannel.route";
import platformTypeRoute from "./routes/platformType.route";
import platformRoute from "./routes/platform.route";
import contactDailyFileRoute from "./routes/contactDailyFileUpload.route";
import vipStatusRoute from "./routes/vipStatus.route";
import uploadDepositsFileRoute from "./routes/depositsFileUpload.route";
import pendingDepositRoute from "./routes/pendingDeposit.route";
import callScheduleRoute from "./routes/callSchedule.route";
import uploadCallLogsFileRoute from "./routes/callLogsFileUpload.route";

const crmRouter = Router();

crmRouter.use("/contacts",authenticateToken,  contactRoute);
crmRouter.use("/cases",authenticateToken, authorizeRoles(Role.ADMIN, Role.MANAGER, Role.CRM, Role.TELESALES, Role.EXEC, Role.LEAD_CRM, Role.LEAD_TELESALES,Role.LEAD_DEV), caseRoute);
crmRouter.use("/call-log",authenticateToken, authorizeRoles(Role.ADMIN, Role.MANAGER, Role.CRM, Role.TELESALES, Role.LEAD_CRM, Role.LEAD_TELESALES,Role.LEAD_DEV), callLogRoute);
crmRouter.use("/call-schedule", authenticateToken,  authorizeRoles(Role.ADMIN, Role.MANAGER, Role.CRM, Role.TELESALES, Role.LEAD_CRM, Role.LEAD_TELESALES,Role.LEAD_DEV), callScheduleRoute)
crmRouter.use("/alias",authenticateToken, authorizeRoles(Role.ADMIN, Role.MANAGER, Role.CRM, Role.TELESALES, Role.LEAD_CRM, Role.LEAD_TELESALES,Role.LEAD_DEV), aliasRoute);
crmRouter.use("/deposit",authenticateToken, authorizeRoles(Role.ADMIN, Role.MANAGER,  Role.CRM, Role.TELESALES, Role.LEAD_CRM, Role.LEAD_TELESALES,Role.LEAD_DEV), depositRoute);
crmRouter.use("/contact-channel",authenticateToken, authorizeRoles(Role.ADMIN, Role.MANAGER, Role.CRM, Role.TELESALES, Role.LEAD_CRM, Role.LEAD_TELESALES,Role.LEAD_DEV), contactChannelRoute);
crmRouter.use("/contact-point",authenticateToken, authorizeRoles(Role.ADMIN, Role.MANAGER, Role.CRM, Role.TELESALES, Role.LEAD_CRM, Role.LEAD_TELESALES,Role.LEAD_DEV), contactPointRoute);
crmRouter.use("/platform-type",authenticateToken, authorizeRoles(Role.ADMIN, Role.MANAGER, Role.CRM, Role.TELESALES, Role.LEAD_CRM, Role.LEAD_TELESALES,Role.LEAD_DEV), platformTypeRoute);
crmRouter.use("/platform",authenticateToken, authorizeRoles(Role.ADMIN, Role.MANAGER, Role.CRM, Role.CRM, Role.LEAD_CRM, Role.LEAD_TELESALES,Role.LEAD_DEV), platformRoute);
crmRouter.use("/contact-csv",authenticateToken, authorizeRoles(Role.ADMIN, Role.MANAGER, Role.LEAD_DEV), contactCsvRoute);
crmRouter.use("/contacts",authenticateToken, authorizeRoles(Role.ADMIN, Role.MANAGER, Role.CRM, Role.TELESALES, Role.LEAD_CRM, Role.LEAD_TELESALES,Role.LEAD_DEV), contactDailyFileRoute);
crmRouter.use("/vip-status",authenticateToken, authorizeRoles(Role.ADMIN, Role.MANAGER, Role.CRM, Role.TELESALES, Role.LEAD_CRM, Role.LEAD_TELESALES,Role.LEAD_DEV), vipStatusRoute);

// Upload deposit file router
crmRouter.use("/deposits",authenticateToken, authorizeRoles(Role.ADMIN, Role.MANAGER, Role.CRM, Role.TELESALES, Role.LEAD_CRM, Role.LEAD_TELESALES,Role.LEAD_DEV), uploadDepositsFileRoute);

// Upload call logs file router
crmRouter.use("/call-log",authenticateToken, authorizeRoles(Role.ADMIN, Role.MANAGER, Role.CRM, Role.TELESALES, Role.LEAD_CRM, Role.LEAD_TELESALES,Role.LEAD_DEV), uploadCallLogsFileRoute);

// Pending deposit router
crmRouter.use("/deposit",authenticateToken, authorizeRoles(Role.ADMIN, Role.MANAGER,  Role.CRM, Role.TELESALES, Role.LEAD_CRM, Role.LEAD_TELESALES,Role.LEAD_DEV), pendingDepositRoute);

export const basePath = '/crm';
export const router = crmRouter;
