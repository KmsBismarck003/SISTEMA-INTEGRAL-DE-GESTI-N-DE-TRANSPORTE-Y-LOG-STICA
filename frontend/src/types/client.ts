export interface Address {
  street: string;
  city: string;
  state: string;
  zipCode: string;
}

export interface Client {
  id: string;
  name: string;
  documentId: string;
  contactName: string;
  email: string;
  phone: string;
  address: Address;
  active: boolean;
}

export interface ClientPayload {
  name: string;
  documentId: string;
  contactName: string;
  email: string;
  phone: string;
  address: Address;
  active: boolean;
}