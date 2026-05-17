export interface Subdomain {
    id: number;
    label: string;
    description: string;
}
export interface CreateSubdomain {
    label: string;
    description: string;
}

export interface UpdateSubdomain {
    label: string;
    description: string;
}