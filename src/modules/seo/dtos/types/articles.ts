export interface Article {
    id: number;
    domain_id: number;
    page_id: number;
    external_url: string;
    vendor_link: string;
    vendor_id: number;
    article_name: string;
    note: string;
    article_tag: string;
    article_link: string;
    content_type: string;
    status: string;
    indexed: string;
    word_count: number;
    created_at?: Date;
    created_by?: string;
    updated_at?: Date;
    updated_by?: string;
    user_id?: string;
}

export interface CreateArticle {
    domain_id: number;
    page_id?: number | null | undefined;
    external_url?: string | null | undefined;
    vendor_link?: string | null | undefined;
    vendor_id?: number| null | undefined;
    article_name: string;
    note?: string | null | undefined;
    article_tag?: string | null | undefined;
    article_link?: string | null | undefined;
    content_type: string;
    status: string;
    indexed: string;
    word_count?: number | null | undefined;
    created_at?: Date;
    created_by?: string;
    updated_at?: Date;
    updated_by?: string;
    user_id?: string | null | undefined;
}

export interface UpdateArticle {
    domain_id: number;
    page_id: number | null | undefined;
    external_url: string | null | undefined;
    vendor_link: string | null | undefined;
    vendor_id: number | null | undefined;
    article_name: string;
    note: string | null | undefined;
    article_tag: string | null | undefined;
    article_link: string | null | undefined;
    content_type: string;
    status: string;
    indexed: string;
    word_count: number | null | undefined;
    created_at: Date;
    created_by: string;
    updated_at: Date;
    updated_by: string;
}