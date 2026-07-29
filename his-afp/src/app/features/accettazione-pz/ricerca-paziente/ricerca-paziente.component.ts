import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators
} from '@angular/forms';
import { AccettazioneService } from '../../../core/accettazione/accettazione.service';
import { PatientSearchResult } from '../../../core/accettazione/accettazione.model';

// Validatore personalizzato: assicura che almeno uno dei tre campi sia stato compilato
const atLeastOneRequiredValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const { nome, cognome, dataNascita } = control.value;
  const hasValue = !!(
    (nome && nome.toString().trim() !== '') ||
    (cognome && cognome.toString().trim() !== '') ||
    dataNascita
  );
  return hasValue ? null : { atLeastOneRequired: true };
};

@Component({
  selector: 'app-ricerca-paziente',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './ricerca-paziente.component.html',
  styleUrl: './ricerca-paziente.component.css'
})
export class RicercaPazienteComponent {
  readonly service = inject(AccettazioneService);
  readonly #fb = inject(FormBuilder);

  // Switch tra le due modalità di ricerca richieste dalla traccia
  searchMode: 'CF' | 'ANAGRAFICA' = 'CF';

  // Form 1: Ricerca per Codice Fiscale
  cfForm: FormGroup = this.#fb.group({
    codiceFiscale: ['', [Validators.required, Validators.minLength(11)]]
  });

  // Form 2: Ricerca per Nome, Cognome e Data di Nascita (campi opzionali, almeno uno obbligatorio)
  anagraficaForm: FormGroup = this.#fb.group(
    {
      nome: [''],
      cognome: [''],
      dataNascita: ['']
    },
    { validators: [atLeastOneRequiredValidator] }
  );

  switchMode(mode: 'CF' | 'ANAGRAFICA'): void {
    this.searchMode = mode;
  }

  onSearchCF(): void {
    if (this.cfForm.invalid) return;
    this.service.searchPatients({ cf: this.cfForm.value.codiceFiscale });
  }

  onSearchAnagrafica(): void {
    if (this.anagraficaForm.invalid) return;

    const rawValue = this.anagraficaForm.value;

    // Filtra ed elimina i campi vuoti mantenendo dataNascita nel formato "YYYY-MM-DD"
    const searchPayload = Object.fromEntries(
      Object.entries(rawValue).filter(
        ([_, value]) => value !== null && value !== undefined && value !== ''
      )
    );

    this.service.searchPatients(searchPayload);
  }

  onSelectPaziente(p: PatientSearchResult): void {
    this.service.selectPatient(p);
  }

  onNewPatient(): void {
    this.service.startNewPatient();
  }
}