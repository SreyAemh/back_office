export interface ContactPoint{
    point_id: number;
    contact_id: number;
    channel_code: string;
    value_raw: string;
    value_norm: string;
    is_primary: number;
    verify_at: Date;
    created_at: Date;
    updated_at: Date;
}

export interface ContactPointResponse extends Omit<ContactPoint, "created_at" |  "updated_at" | "verify_at">{
    created_at: string | null;
    updated_at: string | null;
    verify_at: string | null;
}

export interface ContactPointUpdate {
  contact_id?: number | undefined;
  channel_code: string | undefined;
  value_raw: string | undefined;
  value_norm: string | undefined;
  is_primary: number | undefined;
  verify_at?: Date | null | undefined;
  updated_by: string | null | undefined;
}
