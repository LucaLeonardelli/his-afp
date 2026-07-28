import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { GestionePersonale } from '../../core/Personale/gestione-personale';
import { usernameAvailabilityValidator } from '../../core/Personale/username-validator';
import { UserRole, USER_ROLE_LABELS } from '../../core/Personale/personale.model';

@Component({
  selector: 'app-personale',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './personale.component.html',
  styleUrl: './personale.component.css'
})
export class PersonaleComponent implements OnInit {
  readonly gestionePersonale = inject(GestionePersonale);
  readonly #fb = inject(FormBuilder);

  readonly roleLabels = USER_ROLE_LABELS;
  readonly roles: UserRole[] = ['DOC', 'INF', 'AMM'];

  // Form Reattivo con AsyncValidator sullo Username
  userForm: FormGroup = this.#fb.group({
    username: [
      '',
      [Validators.required, Validators.minLength(3)],
      [usernameAvailabilityValidator(this.gestionePersonale)]
    ],
    password: ['', [Validators.required, Validators.minLength(4)]],
    role: ['DOC', [Validators.required]]
  });

  ngOnInit(): void {
    // Carica la lista degli utenti all'avvio
    this.gestionePersonale.fetchUsers();
  }

  // Getter comodi per il template
  get usernameControl() {
    return this.userForm.get('username');
  }

  get passwordControl() {
    return this.userForm.get('password');
  }

  /**
   * Invia la form per creare un nuovo operatore
   */
  onSubmit(): void {
    if (this.userForm.invalid) {
      this.userForm.markAllAsTouched();
      return;
    }

    this.gestionePersonale.createUser(this.userForm.value, () => {
      // Callback di successo: resetta la form
      this.userForm.reset({ role: 'DOC' });
    });
  }

  /**
   * Cambia il ruolo di un operatore esistente
   */
  onChangeRole(userId: number, event: Event): void {
    const select = event.target as HTMLSelectElement;
    const newRole = select.value as UserRole;
    this.gestionePersonale.updateRole(userId, newRole);
  }

  /**
   * Attiva o disattiva un operatore
   */
  onToggleStatus(userId: number, currentStatus: boolean): void {
    this.gestionePersonale.toggleUserStatus(userId, !currentStatus);
  }
}