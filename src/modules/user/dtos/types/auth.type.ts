import { Role } from "../../../../core/constants/role";

export interface User {
  id: string;
  username: string;
  name: string;
  email: string;
  password: string;
  role: Role;
  created_at: Date;
  status: "active" | "resigned" | "inactive";
  banned?: number | null; 
  updated_at: Date;
  image?: string | null;
}

export interface UserResponse extends Omit<User,"updated_at" | "created_at">{
    created_at: string | null;
    updated_at: string | null;
}

export interface UserInput {
  username: string;
  name: string;
  email: string;
  password: string;
  role: Role;
}

export interface UserInputUpdate {
  username: string;
  name: string;
  email: string;
  password: string;
  role: Role;
  status: "active" | "inactive"| "resigned"
}

export interface ProfileInputUpdate {
  username?: string | undefined;
  name?: string | undefined;
  email?: string | undefined;
  image?: File | null | undefined;
}
