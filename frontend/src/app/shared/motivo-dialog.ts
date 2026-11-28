import { Component, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';

export interface MotivoData { titulo: string; descripcion: string; boton: string }

/** Modal de observación obligatoria para rechazar el pago o cancelar (RF13, RF14, RN-13). */
@Component({
  selector: 'app-motivo-dialog',
  imports: [MatDialogModule, MatFormFieldModule, MatInputModule, MatButtonModule, ReactiveFormsModule],
  template: `
    <h2 mat-dialog-title>{{ data.titulo }}</h2>
    <mat-dialog-content>
      <p class="desc">{{ data.descripcion }}</p>
      <mat-form-field appearance="outline" class="ancho-completo">
        <mat-label>Motivo</mat-label>
        <textarea matInput rows="4" [formControl]="motivo" maxlength="500" cdkFocusInitial></textarea>
        <mat-hint align="end">{{ motivo.value.length }}/500</mat-hint>
        @if (motivo.touched && motivo.hasError('required')) { <mat-error>Ingresa el motivo.</mat-error> }
      </mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Volver</button>
      <button mat-flat-button class="peligro" (click)="confirmar()">{{ data.boton }}</button>
    </mat-dialog-actions>
  `,
  styles: `.desc { color: var(--mf-gris); margin-top: 0; } .peligro { --mat-button-filled-container-color: #b91c1c; }`,
})
export class MotivoDialog {
  protected readonly data = inject<MotivoData>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<MotivoDialog, string>);
  protected readonly motivo = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(500)] });

  confirmar() {
    const texto = this.motivo.value.trim();
    if (!texto) {
      this.motivo.setValue('');
      this.motivo.markAsTouched();
      return;
    }
    this.ref.close(texto);
  }
}
