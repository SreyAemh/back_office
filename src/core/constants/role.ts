export enum Role {
    ADMIN = "admin",
    MANAGER = "manager",

    CRM = "exec_crm",
    LEAD_CRM = "leader_crm",
    LEAD_TELESALES = "leader_telesale",
    TELESALES  = "exec_telesale",
    EXEC = "exec",
    
    DEV = "dev",
    LEAD_DEV = "leader_dev",

    USER = "user",
    EXEC_SEO = "exec_seo",
    LEAD_SEO = "leader_seo",
}

export const userRolesList = Object.values(Role);
