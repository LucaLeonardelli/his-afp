import { inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { APIResponse } from '../models/APIResponse.model';
import { environment } from '../../../environments/environment';
import { CheckUsernameRes, CreateUserDTO, User, UserRole } from './personale.model';
import { catchError, map, Observable, of } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class GestionePersonale {
  readonly #http = inject(HttpClient);
  readonly #users = signal<User[]>([]);
  users = this.#users.asReadonly();

  /**
   * Recupera l'elenco completo degli utenti/operatori
   */
  public fetchUsers() {
    this.#http
      .get<APIResponse<User[]>>(`${environment.apiUrl}/users`)
      .subscribe({
        next: (res) => {
          this.#users.set(res.data);
        },
        error: (err) => {
          console.error('Errore durante il fetch degli utenti:', err);
        },
      });
  }

  /**
   * Creazione di un nuovo operatore sanitario
   */
  public createUser(user: CreateUserDTO, onSuccess?: () => void) {
    this.#http
      .post<APIResponse<User>>(`${environment.apiUrl}/users`, user)
      .subscribe({
        next: (res) => {
          this.#users.update((prev) => [...prev, res.data]);
          if (onSuccess) onSuccess();
        },
        error: (err) => {
          console.error("Errore durante la creazione dell'utente:", err);
        },
      });
  }

  /**
   * Modifica del ruolo dell'operatore
   */
  public updateRole(userId: number, role: UserRole) {
    this.#http
      .patch<APIResponse<User>>(`${environment.apiUrl}/users/${userId}/editrole`, { role })
      .subscribe({
        next: (res) => {
          this.#users.update((prev) =>
            prev.map((u) => (u.id === userId ? { ...u, role: res.data.role } : u))
          );
        },
        error: (err) => {
          console.error('Errore durante la modifica del ruolo:', err);
        },
      });
  }

  /**
   * Attivazione o disattivazione dell'operatore
   */
  public toggleUserStatus(userId: number, active: boolean) {
    const endpoint = active ? 'activate' : 'deactivate';
    this.#http
      .patch<APIResponse<void>>(`${environment.apiUrl}/users/${userId}/${endpoint}`, {})
      .subscribe({
        next: () => {
          this.#users.update((prev) =>
            prev.map((u) => (u.id === userId ? { ...u, isActive: active } : u))
          );
        },
        error: (err) => {
          console.error(`Errore durante ${active ? "l'attivazione" : 'la disattivazione'} dell'utente:`, err);
        },
      });
  }

  /**
   * Verifica disponibilità dello username per AsyncValidator
   */
  public checkUsername(username: string): Observable<boolean> {
    return this.#http
      .get<APIResponse<CheckUsernameRes>>(`${environment.apiUrl}/users/check/${encodeURIComponent(username)}`)
      .pipe(
        map((res) => res.data.available),
        catchError((err) => {
          console.error('Errore durante la verifica dello username:', err);
          // In caso di errore server/rete, consideriamo lo username valido per non bloccare la form
          return of(true);
        })
      );
  }
}