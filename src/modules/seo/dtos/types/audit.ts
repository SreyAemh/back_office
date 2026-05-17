export interface Audit {
    id: number;
    domain_id: number;
    page_id: number;
    article_id: number;
    backlink_id: number;
    audit_type: string;
    note: string;
    summary: string;
    status: string;

    created_at: Date;
    created_by: string;
    updated_at: Date;
}

export interface CreateAudit {
    domain_id: number;
    page_id?: number | null | undefined;
    article_id?: number | null | undefined;
    backlink_id?: number | null | undefined;
    audit_type: string;
    note: string;
    summary: string;
    status: string;

    created_at?: Date;
    created_by?: string;
    updated_at?: Date;
}

export interface UpdateAudit {
    domain_id: number;
    page_id: number;
    article_id: number;
    backlink_id: number;
    audit_type: string;
    note: string;
    summary: string;
    status: string;

    created_at: Date;
    created_by: string;
    updated_at: Date;
}