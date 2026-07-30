import { inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export interface PazienteDimesso {
  id?: number;
  braccialetto: string;
  nome?: string;
  cognome?: string;
  codiceFiscale?: string;
  stato?: string;
  dataOraDimissione?: string;
  data_ora_dimissione?: string;
  dataDimissione?: string;
}

@Injectable({
  providedIn: 'root'
})
export class MonitorDimessiService {
  readonly #http = inject(HttpClient);
  readonly #baseUrl = '/api'; 

  readonly dimessi = signal<PazienteDimesso[]>([]);
  readonly isLoading = signal<boolean>(false);

  loadDimessiUltime24h(): void {
    this.isLoading.set(true);

    this.#http.get<any>(`${this.#baseUrl}/admissions/reports/discharged`).subscribe({
      next: (res) => {
        console.log('📡 Risposta grezza dal Report Dimessi:', res);

        // Estraiamo l'array data risposto da Express: { status: 'success', data: [...] }
        const rawList: any[] = Array.isArray(res) ? res : (res.data || []);
        console.log('📋 Dati grezzi dal Database:', rawList);

        // Mappiamo i campi. Il DB ha già filtrato i dimessi nelle ultime 24h!
        const listaDimessi: PazienteDimesso[] = rawList.map(pz => ({
          ...pz,
          stato: 'DIM',
          codiceFiscale: pz.codiceFiscale || pz.codice_fiscale || '-',
          dataOraDimissione: pz.dataOraDimissione || pz.data_ora_dimissione
        }));

        console.log('✅ Pazienti dimessi pronti per la vista:', listaDimessi);

        this.dimessi.set(listaDimessi);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('❌ Errore HTTP nella chiamata dimessi:', err);
        this.dimessi.set([]);
        this.isLoading.set(false);
      }
    });
  }
}