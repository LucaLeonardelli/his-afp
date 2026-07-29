import { inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { 
  PatientSearchResult, 
  CreateAdmissionRequest, 
  TriageColor, 
  Pathology, 
  ArrivalMode,
  ApiResponse 
} from './accettazione.model';

@Injectable({
  providedIn: 'root'
})
export class AccettazioneService {
  readonly #http = inject(HttpClient);
  readonly #baseUrl = '/api';

  // Signals per la gestione dello stato del workflow
  readonly selectedPatient = signal<PatientSearchResult | null>(null);
  readonly isNewPatient = signal<boolean>(false);
  readonly showForm = signal<boolean>(false);
  
  // Signals per i dati e le ricerche
  readonly triageColors = signal<TriageColor[]>([]);
  readonly pathologies = signal<Pathology[]>([]);
  readonly arrivalModes = signal<ArrivalMode[]>([]);
  readonly searchResults = signal<PatientSearchResult[]>([]);
  readonly isSearching = signal<boolean>(false);

  constructor() {
    this.loadResources();
  }

  /**
   * Carica i dizionari per popolare le select del form
   */
  loadResources(): void {
    this.#http.get<ApiResponse<TriageColor[]>>(`${this.#baseUrl}/resources/triage-colors`)
      .subscribe(res => { if (res.data) this.triageColors.set(res.data); });

    this.#http.get<ApiResponse<Pathology[]>>(`${this.#baseUrl}/resources/pathologies`)
      .subscribe(res => { if (res.data) this.pathologies.set(res.data); });

    this.#http.get<ApiResponse<ArrivalMode[]>>(`${this.#baseUrl}/resources/arrival-modes`)
      .subscribe(res => { if (res.data) this.arrivalModes.set(res.data); });
  }

  /**
   * Ricerca pazienti storici
   */
  searchPatients(params: { cf?: string; nome?: string; cognome?: string; dataNascita?: any }): void {
    this.isSearching.set(true);

    this.#http.get<ApiResponse<PatientSearchResult[]>>(`${this.#baseUrl}/admissions`).subscribe({
      next: (res) => {
        this.isSearching.set(false);
        const data: PatientSearchResult[] = res.data || [];

        let filtered = data;

        if (params.cf) {
          const searchCf = params.cf.trim().toUpperCase();
          filtered = data.filter(p => p.codiceFiscale?.toUpperCase().includes(searchCf));
        } else {
          if (params.nome) {
            filtered = filtered.filter(p => p.nome?.toLowerCase().includes(params.nome!.toLowerCase().trim()));
          }
          if (params.cognome) {
            filtered = filtered.filter(p => p.cognome?.toLowerCase().includes(params.cognome!.toLowerCase().trim()));
          }
          
          // CONTROLLO DATA ROBUSTO
          if (params.dataNascita) {
            filtered = filtered.filter(p => {
              if (!p.dataNascita) return false;
              return this.areDatesEqual(params.dataNascita, p.dataNascita);
            });
          }
        }

        // Elimina duplicati basandosi sul Codice Fiscale
        const uniquePatients = Array.from(
          new Map(filtered.map(item => [item.codiceFiscale, item])).values()
        );

        this.searchResults.set(uniquePatients);
      },
      error: (err) => {
        console.error('Errore durante la ricerca pazienti:', err);
        this.isSearching.set(false);
        this.searchResults.set([]);
      }
    });
  }

  /**
   * Funzione helper per confrontare la data inserita nel form con quella salvata nel DB
   */
  private areDatesEqual(dateInput: any, patientDateStr: string): boolean {
    if (!dateInput || !patientDateStr) return false;
    try {
      // 1. Data cercata (es. "2005-12-27")
      let targetDateStr = '';
      if (dateInput instanceof Date) {
        targetDateStr = dateInput.toISOString().split('T')[0];
      } else if (typeof dateInput === 'string') {
        targetDateStr = dateInput.trim().split('T')[0];
      }

      // 2. Data salvata nel paziente (es. "2005-12-27T00:00:00.000Z" o "27/12/2005")
      let patientStr = patientDateStr.trim();

      // Controllo rapido: se la data ISO del DB comincia con "2005-12-27", abbiamo già un match
      if (patientStr.startsWith(targetDateStr)) {
        return true;
      }

      // Gestione formato italiano (27/12/2005) -> convertito in YYYY-MM-DD
      if (patientStr.includes('/')) {
        const parts = patientStr.split('/');
        if (parts.length === 3) {
          patientStr = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
        }
      } else if (patientStr.includes('T')) {
        patientStr = patientStr.split('T')[0];
      }

      return targetDateStr === patientStr;
    } catch {
      return false;
    }
  }

  /**
   * Seleziona un paziente esistente trovato
   */
  selectPatient(patient: PatientSearchResult): void {
    this.selectedPatient.set(patient);
    this.isNewPatient.set(false);
    this.showForm.set(true);
  }

  /**
   * Avvia la procedura per un nuovo paziente
   */
  startNewPatient(): void {
    this.selectedPatient.set(null);
    this.isNewPatient.set(true);
    this.showForm.set(true);
  }

  /**
   * Torna alla fase di ricerca
   */
  resetWorkflow(): void {
    this.selectedPatient.set(null);
    this.isNewPatient.set(false);
    this.showForm.set(false);
    this.searchResults.set([]);
  }

  /**
   * Registra il nuovo ingresso (Triage)
   */
  createAdmission(payload: CreateAdmissionRequest, onSuccess: () => void): void {
    this.#http.post<ApiResponse<{ id: number; braccialetto: string }>>(`${this.#baseUrl}/admissions`, payload)
      .subscribe({
        next: (res) => {
          if (res.status === 'success') {
            alert(`Accettazione creata con successo! Braccialetto: ${res.data?.braccialetto}`);
            this.resetWorkflow();
            onSuccess();
          }
        },
        error: (err) => {
          alert(`Errore durante la creazione: ${err.error?.message || 'Verificare i dati inseriti'}`);
        }
      });
  }
}