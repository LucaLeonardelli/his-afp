import { AbstractControl, AsyncValidatorFn, ValidationErrors } from '@angular/forms';
import { Observable, timer, of } from 'rxjs';
import { switchMap, map, catchError, first } from 'rxjs/operators';
import { GestionePersonale } from './gestione-personale';

export function usernameAvailabilityValidator(gestionePersonale: GestionePersonale): AsyncValidatorFn {
  return (control: AbstractControl): Observable<ValidationErrors | null> => {
    if (!control.value) {
      return of(null);
    }

    return timer(300).pipe(
      switchMap(() => gestionePersonale.checkUsername(control.value)),
      map((isAvailable) => (isAvailable ? null : { usernameTaken: true })),
      catchError(() => of(null)),
      first()
    );
  };
}