import { z } from "zod"

export const CreateVendorSchema = z.object({
    name: z
        .string()
        .min(3, "Vendor name must be at least 3 characters long")
        .max(255, "Vendor name must not exceed 100 characters"),

    site_url: z
        .string()
        .url("Site URL must be a valid URL")
        .max(2048, "Site URL is too long")
        .nullable()
        .optional(),
        

    contact_name: z
        .string()
        .min(2, "Contact name must be at least 2 characters long")
        .max(100, "Contact name must not exceed 100 characters")
        .nullable()
        .optional(),

    contact_email: z
        .string()
        .email("Contact email must be a valid email address")
        .max(255, "Email address is too long")
        .nullable()
        .optional(),

    notes: z
        .string()
        .max(500, "Note must not exceed 500 characters")
        .nullable()
        .optional(),
});