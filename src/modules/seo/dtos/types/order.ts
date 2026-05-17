export interface Order {
  id: number;
  created_at: Date;
  created_by: string;
  updated_at: Date;
  updated_by: string;

  order_type: string;
  requester_id: string;
  domain_id: number;
  article_id: number;
  backlink_id: number;
  cost: number;
  service_link: string;
  order_status: string;
  quality_status: string;
  acceptance_status: string;
  service_provider: string;
  note: string;
}

export interface CreatedOrder {
  order_type: string;
  domain_id?: number | null | undefined;
  article_id?: number | null | undefined;
  backlink_id?: number | null | undefined;
  cost: number;
  requester_id: string;
  service_link?: string| null | undefined;
  order_status: "pending" | "declined" | "approved";
  quality_status?: "not_achieved" | "achieved" | null | undefined;
  acceptance_status?: "onhold" | "paid" | null | undefined;
  service_provider?: string | null | undefined;
  note?: string;
}

export interface updatedOrder {
  order_type?: string | null | undefined;
  requester_id?: string | null | undefined;
  domain_id?: number | null | undefined;
  article_id?: number | null | undefined;
  backlink_id?: number | null | undefined;
  cost?: number | null | undefined;
  service_link?:  string| null | undefined;
  order_status?: "pending" | "declined" | "approved";
  quality_status?: "not_achieved" | "achieved" | null | undefined;
  acceptance_status?: "onhold" | "paid" | null | undefined;
  service_provider?: string | null | undefined;
  note?: string| null | undefined;
}
