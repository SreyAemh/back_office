export interface Domain {
    id: number;
    domain_name: string;
    domain_link: string;
    protocol_id: number;
    subdomain_id: number;
    domain_user_id: number;
    domain_email_id: number;
    like_entity: string;
    drive_link: string;
    short_desc: string;
    long_desc: string;
    note: string;
    tel: string;
    created_at: Date;
    created_by: string;
    updated_at: Date;
    updated_by: string;
    entity_address?: string;
}

export interface CreateDomain {
    domain_name: string;
    domain_link: string;
    protocol_id: number;
    subdomain_id?: number | null | undefined;
    domain_user_id?: number | null | undefined;
    domain_user?: string | null | undefined;
    domain_user_pw?: string | null | undefined;
    domain_email_id?: number | null | undefined;
    domain_email?: string | null | undefined;
    domain_email_pw?: string | null | undefined;
    link_entity?: string;
    drive_link?: string;
    short_desc?: string;
    long_desc?: string;
    note?: string;
    tel?: string;
    created_at?: Date;
    created_by?: string;
    updated_at?: Date;
    updated_by?: string;
    entity_address?: string | null | undefined;
}

export interface UpdateDomain {
    domain_name: string;
    domain_link: string;
    protocol_id: number;
    subdomain_id: number;
    domain_user_id: number;
    domain_email_id: number;
    link_entity?: string;
    drive_link?: string;
    short_desc?: string;
    long_desc?: string;
    note?: string;
    tel?: string;
    created_at?: Date;
    created_by?: string;
    updated_at?: Date;
    updated_by?: string;
    entity_address: string;
}

export interface DomainGroup {
  id: number;
  domain_name: string;
  domain_link: string;
  protocol_id: number;
  subdomain_id: number;
  domain_user: string;
  user_password:string;
  domain_email: string;
  email_password:string;
  drive_link?: string;
  short_desc?: string;
  subdomain:string;
  long_desc?: string;
  link_entity: string;
  user_id?: string;
  note?: string;
  tel?: string;
  created_at: Date;
  created_by: string;
  updated_at?: Date;
  updated_by?: string;
  entity_address?: string;

  pages: PageWithDomain[];
  articles: ArticleWithDomain[];
  backlinks: BackLinkWithDomain[];
}

export interface PageWithDomain {
  path: string;
  canonical_url: string;
  indexable: boolean;
  meta_title: string;
  meta_description: string;
  content_hash: string;
}

export interface ArticleWithDomain {
  external_url: string;
  vendor_link: string;
  article_name: string;
  article_note: string;
  article_tag: string;
  content_type: string;
  article_status: string;
  article_indexed: boolean;
  word_count: number;

}

export interface BackLinkWithDomain {
  source_domain: string;
  backlink_note: string;
  source_url: string;
  target_url: string;
  backlink_status: string;
  backlink_indexed: boolean;
  price_usd: number;
}