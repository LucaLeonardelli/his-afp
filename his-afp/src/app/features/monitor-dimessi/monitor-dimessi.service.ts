import { inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export interface PazienteDimesso {
  id: number;
  braccialetto: string;
  nome?: string;
  cognome?: string;
  codiceFiscale?: string;
  stato: string;
  data_ora_dimissione?: string;
  dataOraDimissione?: string;
  dataDimissione?: string;
  patient?: any; // Per verificare se i dati anagrafici sono dentro un oggetto annidato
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

    this.#http.get<any>(`${this.#baseUrl}/admissions`).subscribe({
      next: (res) => {
        // --- LOG 1: Vediamo cosa risponde davvero l'API ---
        console.log('📡 Risposta grezza dal Server:', res);

        // Se l'API restituisce l'array diretto oppure res.data
        const allData: PazienteDimesso[] = Array.isArray(res) ? res : (res.data || []);
        console.log('📋 Lista admissions ricevuta:', allData);

        const now = new Date().getTime();
        const twentyFourHoursAgo = now - (24 * 60 * 60 * 1000);

        const filtrati = allData.filter(pz => {
          const dataStringa = pz.data_ora_dimissione || pz.dataOraDimissione || pz.dataDimissione;
          
          console.log(`Paziente ${pz.braccialetto}: stato=${pz.stato}, data=${dataStringa}`);

          if (pz.stato !== 'DIM' || !dataStringa) {
            return false;
          }

          const dischargeTime = new Date(dataStringa).getTime();
          return dischargeTime >= twentyFourHoursAgo;
        });

        // --- LOG 2: Vediamo cosa ha filtrato ---
        console.log('✅ Pazienti filtrati con successo:', filtrati);

        this.dimessi.set(filtrati);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('❌ Errore HTTP nella chiamata:', err);
        this.dimessi.set([]);
        this.isLoading.set(false);
      }
    });
  }
}