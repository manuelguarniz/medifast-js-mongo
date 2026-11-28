import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { Perfil as PerfilModelo } from '../../core/models';
import { aIso, deIso, leerError } from '../../core/formato';
import { CELULAR, coinciden, CORREO, fechaPasada } from '../../shared/validadores';

const MENSAJES: Record<string, string> = {
  nombres: 'Ingresa tus nombres.',
  apellidos: 'Ingresa tus apellidos.',
  fechaNacimiento: 'Ingresa una fecha de nacimiento anterior a hoy.',
  celular: 'Ingresa 9 dígitos que empiecen con 9.',
  correo: 'Ingresa un correo válido.',
  actual: 'Ingresa tu contraseña actual.',
  nueva: 'La contraseña debe tener al menos 8 caracteres.',
  confirmacion: 'Las contraseñas no coinciden.',
};

/** P6 — Mi perfil: datos editables, documento de solo lectura y cambio de contraseña (RF11). */
@Component({
  selector: 'app-perfil',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, MatDatepickerModule],
  template: `
    <div class="pagina angosta">
      <p class="eyebrow">Cuenta</p>
      <h1 class="titulo">Mi perfil</h1>
      <p class="subtitulo">Mantén tus datos de contacto al día.</p>

      <section class="tarjeta">
        <h2>Datos personales</h2>
        <form [formGroup]="datos" (ngSubmit)="guardar()">
          <div class="fila">
            <mat-form-field appearance="outline"><mat-label>Tipo de documento</mat-label><input matInput [value]="perfil()?.tipoDocumento ?? ''" disabled /></mat-form-field>
            <mat-form-field appearance="outline"><mat-label>N.º de documento</mat-label><input matInput [value]="perfil()?.numeroDocumento ?? ''" disabled />
              <mat-hint>No se puede modificar</mat-hint></mat-form-field>
          </div>
          <div class="fila">
            <mat-form-field appearance="outline"><mat-label>Nombres</mat-label><input matInput formControlName="nombres" /><mat-error>{{ msg(datos, 'nombres') }}</mat-error></mat-form-field>
            <mat-form-field appearance="outline"><mat-label>Apellidos</mat-label><input matInput formControlName="apellidos" /><mat-error>{{ msg(datos, 'apellidos') }}</mat-error></mat-form-field>
          </div>
          <div class="fila">
            <mat-form-field appearance="outline">
              <mat-label>Fecha de nacimiento</mat-label>
              <input matInput [matDatepicker]="dp" formControlName="fechaNacimiento" [max]="hoy" />
              <mat-datepicker-toggle matSuffix [for]="dp" /><mat-datepicker #dp />
              <mat-error>{{ msg(datos, 'fechaNacimiento') }}</mat-error>
            </mat-form-field>
            <mat-form-field appearance="outline"><mat-label>Celular</mat-label><input matInput formControlName="celular" maxlength="9" inputmode="numeric" /><mat-error>{{ msg(datos, 'celular') }}</mat-error></mat-form-field>
          </div>
          <mat-form-field appearance="outline" class="ancho-completo"><mat-label>Correo</mat-label><input matInput formControlName="correo" type="email" /><mat-error>{{ msg(datos, 'correo') }}</mat-error></mat-form-field>
          <button mat-flat-button [disabled]="guardando()">Guardar cambios</button>
        </form>
      </section>

      <section class="tarjeta">
        <h2>Cambiar contraseña</h2>
        <form [formGroup]="clave" (ngSubmit)="cambiarClave()">
          <mat-form-field appearance="outline" class="ancho-completo"><mat-label>Contraseña actual</mat-label><input matInput type="password" formControlName="actual" autocomplete="current-password" /><mat-error>{{ msg(clave, 'actual') }}</mat-error></mat-form-field>
          <div class="fila">
            <mat-form-field appearance="outline"><mat-label>Nueva contraseña</mat-label><input matInput type="password" formControlName="nueva" autocomplete="new-password" /><mat-error>{{ msg(clave, 'nueva') }}</mat-error></mat-form-field>
            <mat-form-field appearance="outline"><mat-label>Confirmar nueva contraseña</mat-label><input matInput type="password" formControlName="confirmacion" autocomplete="new-password" /><mat-error>{{ msg(clave, 'confirmacion') }}</mat-error></mat-form-field>
          </div>
          <button mat-stroked-button [disabled]="guardando()">Actualizar contraseña</button>
        </form>
      </section>
    </div>
  `,
  styles: `
    .angosta { max-width: 820px; }
    section { margin-bottom: 20px; }
    h2 { margin-top: 0; font-size: 18px; }
    .fila { display: grid; grid-template-columns: 1fr 1fr; gap: 0 12px; }
    @media (max-width: 600px) { .fila { grid-template-columns: 1fr; } }
    mat-form-field { width: 100%; }
  `,
})
export class Perfil implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly snack = inject(MatSnackBar);
  private readonly fb = inject(FormBuilder).nonNullable;
  protected readonly hoy = new Date();
  protected readonly perfil = signal<PerfilModelo | null>(null);
  protected readonly guardando = signal(false);
  private servidor: Record<string, string> = {};

  protected readonly datos = this.fb.group({
    nombres: ['', [Validators.required, Validators.maxLength(100)]],
    apellidos: ['', [Validators.required, Validators.maxLength(100)]],
    fechaNacimiento: [null as Date | null, [Validators.required, fechaPasada]],
    celular: ['', [Validators.required, Validators.pattern(CELULAR)]],
    correo: ['', [Validators.required, Validators.pattern(CORREO)]],
  });
  protected readonly clave = this.fb.group(
    { actual: ['', Validators.required], nueva: ['', [Validators.required, Validators.minLength(8)]], confirmacion: ['', Validators.required] },
    { validators: coinciden('nueva', 'confirmacion') },
  );

  async ngOnInit() {
    try {
      const p = await this.api.perfil();
      this.perfil.set(p);
      this.datos.reset({ ...p, fechaNacimiento: deIso(p.fechaNacimiento) });
    } catch (e) {
      this.aviso(leerError(e).message);
    }
  }

  protected msg(form: FormGroup, campo: string) {
    const c = form.get(campo);
    if (c?.hasError('servidor')) return this.servidor[campo];
    if (campo === 'confirmacion' && c?.hasError('required')) return 'Confirma tu contraseña.';
    return MENSAJES[campo];
  }

  private aplicarErrores(form: FormGroup, errors: Record<string, string> = {}) {
    this.servidor = errors;
    for (const campo of Object.keys(errors)) {
      form.get(campo)?.setErrors({ servidor: true });
      form.get(campo)?.markAsTouched();
    }
  }

  private aviso(texto: string) {
    this.snack.open(texto, 'Cerrar', { duration: 4000 });
  }

  async guardar() {
    if (this.datos.invalid) return this.datos.markAllAsTouched();
    this.guardando.set(true);
    try {
      const v = this.datos.getRawValue();
      const p = await this.api.actualizarPerfil({ ...v, fechaNacimiento: aIso(v.fechaNacimiento!) });
      this.perfil.set(p);
      this.auth.actualizarNombre(p.nombres, p.apellidos);
      this.aviso('Tus datos fueron actualizados.');
    } catch (e) {
      const err = leerError(e);
      this.aplicarErrores(this.datos, err.errors);
      this.aviso(err.message);
    } finally {
      this.guardando.set(false);
    }
  }

  async cambiarClave() {
    if (this.clave.invalid) return this.clave.markAllAsTouched();
    this.guardando.set(true);
    try {
      const r = await this.api.cambiarContrasena(this.clave.getRawValue());
      this.clave.reset();
      this.aviso(r.message);
    } catch (e) {
      const err = leerError(e);
      this.aplicarErrores(this.clave, err.errors);
      this.aviso(err.message);
    } finally {
      this.guardando.set(false);
    }
  }
}
