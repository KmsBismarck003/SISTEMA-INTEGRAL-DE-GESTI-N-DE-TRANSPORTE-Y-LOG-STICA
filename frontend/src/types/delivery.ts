export interface Incident {
  time: string;
  type: string;
  description: string;
  vehicleDamage?: boolean;
  damageDescription?: string;
  damagePhoto?: string;
}

export interface IncidentPayload {
  type: string;
  description: string;
  vehicleDamage: boolean;
  damageDescription: string;
  damagePhoto: string;
  time: string;
}

export interface Delivery {
  id: string;
  deliveryCode: string;
  clientId: string;
  routeId: string;
  vehicleId: string;
  operatorId: string;
  date: string;
  scheduledTime: string;
  estimatedDurationMin: number;
  actualDurationMin: number | null;
  delayMin: number;
  delayReason: string;
  cargoType?: string;
  cargoDescription?: string;
  cargoWeightKg?: number;
  cargoQuantity?: number;
  departedAt?: string;
  deliveredAt?: string;
  status: string;
  incidents: Incident[];
  arrivedOk?: boolean;
  deliveryEvidence?: string;
  deliveryNotes?: string;
  overdue?: boolean;
  returnOverdue?: boolean;
}

export interface DeliveryPayload {
  deliveryCode: string;
  clientId: string;
  routeId: string;
  vehicleId: string;
  operatorId: string;
  date: string;
  scheduledTime: string;
  estimatedDurationMin: number;
  delayMin: number;
  delayReason: string;
  cargoType?: string;
  cargoDescription?: string;
  cargoWeightKg?: number;
  cargoQuantity?: number;
  status: string;
  incidents: Incident[];
  active: boolean;
}

export interface TimelineEvent {
  action: string;
  username: string;
  changeDetails: string;
  timestamp: string;
}

export interface DeliveryConfirmationPayload {
  arrivedOk: boolean;
  evidence: string;
  notes: string;
}