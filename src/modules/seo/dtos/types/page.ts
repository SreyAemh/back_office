export interface Page {
    id: number;
    domain_id: number;
    path: string;
    canonical_url: string;
    http_status: number;
    indexable: number;
    meta_title: string;
    meta_description: string;
    content_hash: string;
    created_at?: Date;
    created_by?: string;
    updated_at?: Date;
}

export interface CreatePage {
    domain_id: number;
    path: string;
    canonical_url: string;
    http_status: number;
    indexable: number;
    meta_title: string;
    meta_description?: string | undefined;
    content_hash: string;
    created_by?: string | undefined;
    created_at?: Date | undefined;
    updated_at?: Date | undefined;
}


export interface UpdatePage {
    domain_id: number;
    path: string;
    canonical_url: string;
    http_status: number;
    indexable: number;
    meta_title: string;
    meta_description: string;
    content_hash: string;
    created_by?: string;
    updated_at?: Date;
    created_at?: Date;
}