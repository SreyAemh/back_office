export interface DomainEmail {
    id: number;
    email: string;
    email_pw: string;
}

export interface DomainEmailCreate {
    email: string;
    email_pw: string;
}

export interface DomainEmailUpdated {
    email: string;
    email_pw: string;
}