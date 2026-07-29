import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

// PrimeNG Imports
import { InputText } from 'primeng/inputtext';
import { Button } from 'primeng/button';
import { Message } from 'primeng/message';
import { DatePicker } from 'primeng/datepicker';
import { SelectModule } from 'primeng/select';
import { Textarea } from 'primeng/textarea';
import { Fieldset } from 'primeng/fieldset';

// Domain Services & Components
import { GestioneRisorse } from '../../core/Risorse/gestione-risorse';
import { PatientManager } from '../../core/Pazienti/patient-manager';
import { PatientAdmission } from '../../core/Pazienti/Pazienti.model';
import { AccettazioneService } from '../../core/accettazione/accettazione.service';
import { RicercaPazienteComponent } from './ricerca-paziente/ricerca-paziente.component';

@Component({
  selector: 'his-accettazione-pz',
  standalone: true,
  imports: [
    CommonModule,
    InputText,
    ReactiveFormsModule,
    Button,
    Message,
    DatePicker,
    SelectModule,
    Textarea,
    Fieldset,
    RicercaPazienteComponent
  ],
  templateUrl: './accettazione-pz.html',
  styleUrl: './accettazione-pz.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccettazionePz {
  gestioneRisorse = inject(GestioneRisorse);
  patientManager = inject(PatientManager);
  accettazioneService = inject(AccettazioneService);

  readonly maxDate = new Date();
  readonly sexOption = [
    { code: 'M', desc: 'Maschio' },
    { code: 'F', desc: 'Femmina' },
  ];

  readonly #fb = inject(FormBuilder);

  paziente = this.#fb.group({
    anagrafica: this.#fb.group({
      nome: ['', [Validators.required]],
      cognome: ['', [Validators.required]],
      dataNascita: ['', [Validators.required]],
      codiceFiscale: [
        '',
        [Validators.required, Validators.pattern('[A-Z]{6}\\d{2}[A-Z]\\d{2}[A-Z]\\d{3}[A-Z]')],
      ],
      sesso: ['', [Validators.required]],
    }),
    sanitaria: this.#fb.group({
      patologia: ['', [Validators.required]],
      codiceColore: ['', [Validators.required]],
      modArrivo: ['', [Validators.required]],
      noteTriage: ['', [Validators.required, Validators.maxLength(500)]],
    }),
  });

  constructor() {
    // Reazione automatica alla selezione della ricerca
    effect(() => {
      const patient = this.accettazioneService.selectedPatient();
      const isNew = this.accettazioneService.isNewPatient();

      if (patient) {
        // Paziente storico trovato: popoliamo l'anagrafica e disabilitiamo le modifiche anagrafiche
        this.paziente.patchValue({
          anagrafica: {
            nome: patient.nome,
            cognome: patient.cognome,
            dataNascita: patient.dataNascita ? new Date(patient.dataNascita) : null as any,
            codiceFiscale: patient.codiceFiscale,
            sesso: patient.sex || 'M',
          }
        });
        this.paziente.get('anagrafica')?.disable();
      } else if (isNew) {
        // Nuovo paziente: sblocchiamo il form e puliamo i valori
        this.paziente.reset();
        this.paziente.get('anagrafica')?.enable();
      }
    });
  }

  checkFormControl(control: string) {
    const fc = this.paziente.get(control);
    return fc?.invalid && (fc.touched || fc.dirty);
  }

  checkFormControlError(control: string, err: string) {
    const fc = this.paziente.get(control);
    if (fc && fc.hasError(err)) {
      return fc.getError(err);
    } else {
      return null;
    }
  }

  onBackToSearch() {
    this.accettazioneService.resetWorkflow();
  }

  onSubmit() {
    if (this.paziente.valid) {
      // Usiamo getRawValue() per recuperare anche i campi disabilitati dell'anagrafica
      const payload = this.paziente.getRawValue() as PatientAdmission;
      console.log(payload);
      this.patientManager.admitPatient(payload);
      this.accettazioneService.resetWorkflow();
    } else {
      this.paziente.markAllAsTouched();
    }
  }
}