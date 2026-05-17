export interface BackLink {
    id: number;
    domain_id: number;
    source_domain: string;
    note: string;
    source_url: string;
    target_url: string;
    internal_page_id: number;
    anchor_text: string;
    type_id: number;
    rel_id: number;
    status: string;
    indexed: string;
    price_usd: number;
    vendor_id: number;
    created_at: Date;
    created_by: string;
    updated_at: Date;
    updated_by: string;
}

export interface CreateBackLink {
    domain_id: number;
    source_domain: string;
    note: string;
    source_url: string;
    target_url: string;
    internal_page_id?: number | null | undefined;
    anchor_text?: string;
    type_id: number;
    rel_id?: number | null | undefined;
    status: string;
    indexed: string;
    price_usd: number;
    vendor_id?: number | null | undefined;
    created_at?: Date;
    created_by?: string;
    updated_at?: Date;
    updated_by?: string;
}

export interface UpdateBackLink {
    domain_id: number;
    source_domain: string;
    note: string;
    source_url: string;
    target_url: string;
    internal_page_id: number;
    anchor_text: string;
    type_id: number;
    rel_id: number;
    status: string;
    indexed: string;
    price_usd: number;
    vendor_id: number;
    created_at: Date;
    created_by: string;
    updated_at: Date;
    updated_by: string;
}