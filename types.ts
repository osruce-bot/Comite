export enum Severity {
  AMONESTACIÓN = 'Amonestación',
  LEVE = 'Leve',
  GRAVE = 'Grave',
  MUY_GRAVE = 'Muy Grave',
}

export enum IncidentPhase {
  REGISTRO = 'Registro',
  DESCARGO = 'Descargo',
  RESOLUCION = 'Resolución',
  APELACION = 'Apelación',
  CERRADO = 'Cerrado',
}

export interface UITConfig {
  year: number;
  value: number;
  lastUpdated?: string;
  isDeleted?: boolean;
  synced?: boolean;
}

export interface User {
    username: string;
    password?: string; // Optional for current session, required for storage
    role: 'ADMIN' | 'USER';
    name: string;
    lastUpdated?: string;
    isDeleted?: boolean;
    synced?: boolean;
}

export interface Incident {
  id: string; // Manual ID
  internalId: string; // UUID for app management
  title?: string; // Breve descripción / Asunto
  dateIncident: string; // ISO Date
  dateCreated: string; // ISO Date (Fecha de ingreso)
  adminReport: string;
  apartment: string;
  
  // Phase 1: Descargo
  // Deadline: 10 days after dateCreated
  dateDescargoDeadline: string; 
  dateDescargoActual: string | null;
  descargoNotes?: string;

  // Phase 2: Resolución
  // Deadline: 10 days after dateDescargoActual
  dateResolutionDeadline: string | null;
  dateResolutionActual: string | null;
  resolutionNotes?: string;
  
  // Sanction Data (Filled during Resolution)
  severity?: Severity;
  sanctionAmount?: number; // Calculated from UIT
  banPeriod?: string; // Time of inhabilitation
  
  // Phase 3: Apelación
  // Deadline: 3 days after dateResolutionActual
  dateAppealDeadline: string | null;
  dateAppealActual: string | null;
  appealNotes?: string;

  status: IncidentPhase;
  isClosed: boolean;
  
  lastUpdated?: string; // ISO Timestamp for sync
  isDeleted?: boolean; // Soft delete flag
  synced?: boolean; // True if confirmed to exist on server
}