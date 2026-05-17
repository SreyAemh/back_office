export interface DomainUser {
    id: number;
    user: string;
    user_pw: string;
}

export interface DomainUserCreate {
    user: string;
    user_pw: string;
}

export interface DomainUserUpdated {
    user?: string;
    user_pw?: string;
}