import { Role } from "../../../../core/constants/role";

export interface User {
  id: string;
  username: string;
  name?: string;
  email?: string;
  image?: string | null;
  created_at: Date;
  updated_at: Date;
  role?: Role | null;
  banned?: boolean | null;
  ban_reason?: string | null;
  ban_expires?: Date | null;
  status: 'active' | 'inactive' | 'resigned';
}
