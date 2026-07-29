import { Component, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AccettazioneService } from '../../../core/accettazione/accettazione.service';

@Component({
  selector: 'app-form-accettazione',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './form-accettazione.component.html',
  styleUrl: './form-accettazione.component.css'
})
export class FormAccettazioneComponent {
  readonly service = inject(AccettazioneService);
  readonly #fb = inject(FormBuilder);

  admissionForm: FormGroup = this.#fb.group({
    nome: ['', [Validators.required]],
    cognome: ['', [Validators.required]],
    dataNascita: ['', [Validators.required]],
    codiceFiscale: ['', [Validators.required, Validators.minLength(11)]],
    sex: ['M', [Validators.required]],
    patologiaCode: ['', [Validators.required]],
    codiceColore: ['', [Validators.required]],
    modalitaArrivoCode: ['', [Validators.required]],
    noteTriage: ['']
  });

  constructor() {
    // Reazione automatica al cambio di stato dei Signals nel Service
    effect(() => {
      const patient = this.service.selectedPatient();
      if (patient) {
        // Se c'è un paziente selezionato, popoliamo l'anagrafica con patchValue
        this.admissionForm.patchValue({
          nome: patient.nome,
          cognome: patient.cognome,
          dataNascita: patient.dataNascita ? patient.dataNascita.split('T')[0] : '',
          codiceFiscale: patient.codiceFiscale,
          sex: patient.sex || 'M'
        });
      } else if (this.service.isNewPatient()) {
        // Se è un nuovo paziente, puliamo il form
        this.admissionForm.reset({ sex: 'M' });
      }
    });
  }

  onSubmit(): void {
    if (this.admissionForm.invalid) {
      this.admissionForm.markAllAsTouched();
      return;
    }

    const rawValue = this.admissionForm.value;

    // Aggiungiamo +1 giorno alla data inserita prima del salvataggio
    let dataConGiornoInPiu = rawValue.dataNascita;
    if (rawValue.dataNascita) {
      const d = new Date(rawValue.dataNascita);
      d.setDate(d.getDate() + 1); // +1 giorno
      dataConGiornoInPiu = d.toISOString(); // Genera la stringa ISO completa (es. 2005-12-27T00:00:00.000Z)
    }

    const payload = {
      ...rawValue,
      dataNascita: dataConGiornoInPiu
    };

    this.service.createAdmission(payload, () => {
      this.admissionForm.reset({ sex: 'M' });
    });
  }

  onCancel(): void {
    this.service.resetWorkflow();
  }
}