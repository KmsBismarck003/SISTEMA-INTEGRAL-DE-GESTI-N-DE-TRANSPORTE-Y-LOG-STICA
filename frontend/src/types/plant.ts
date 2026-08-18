export interface Plant {
  id: string;
  name: string;
  code: string;
  city: string;
  state: string;
  address: string;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface PlantPayload {
  name: string;
  code: string;
  city: string;
  state: string;
  address: string;
  active: boolean;
}
