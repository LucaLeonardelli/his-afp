export type SexType = 'M' | 'F' | 'ALTRO';

export interface PatientSearchResult {
  id?: number;
  nome: string;
  cognome: string;
  dataNascita: string;
  codiceFiscale: string;
  sex?: SexType;
}

export interface CreateAdmissionRequest {
  nome: string;
  cognome: string;
  dataNascita: string;
  codiceFiscale: string;
  sex: SexType;
  patologiaCode: string;
  codiceColore: string;
  modalitaArrivoCode: string;
  noteTriage?: string;
}

export interface TriageColor {
  code: string;
  displayName: string;
  priority: number;
  hexValue: string;
}

export interface Pathology {
  code: string;
  description: string;
}

export interface ArrivalMode {
  code: string;
  description: string;
}

export interface ApiResponse<T> {
  status: 'success' | 'fail' | 'error';
  data?: T;
  results?: number;
  code?: number;
  message?: string;
}