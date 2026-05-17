export interface Vendor {
    id: number;
    name: string;
    site_url: string;
    contact_name: string;
    contact_email: string;
    notes: string;
    created_at: Date;
    updated_at: Date;
}

export interface CreateVendor {
    name: string;
    site_url?: string | null | undefined;
    contact_name?: string | null | undefined;
    contact_email?: string | null | undefined;
    notes?: string | null | undefined;
}

export interface UpdateVendor {
    name: string;
    site_url: string;
    contact_name: string;
    contact_email: string;
    notes: string;
}