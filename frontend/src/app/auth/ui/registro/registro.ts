import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../application/auth.service';
import { aIso } from '../../../shared/domain/model/fechas';
import { leerError } from '../../../shared/infrastructure/http/http';
import { CELULAR, coinciden, CORREO, documentoValido, fechaPasada } from '../../../shared/ui/validadores';

/** P1 — Registro de paciente (RF02). */
@Component({
  selector: 'app-registro',
  imports: [ReactiveFormsModule, RouterLink, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule, MatIconModule, MatDatepickerModule, MatProgressSpinnerModule],
  template: `
    <div class="shell">
      <section class="intro">
        <div class="marca"><span class="logo"><mat-icon>monitor_heart</mat-icon></span> MEDIFAST</div>
        <div class="detalle">
          <h2>Crea tu cuenta de paciente</h2>
          <p>Solo pedimos datos administrativos para gestionar tu cita. No guardamos información clínica.</p>
        </div>
        <small class="detalle">Consultorio Medifast · Trujillo, Perú</small>
      </section>
      <section class="form-lado">
        <form class="form" [formGroup]="form" (ngSubmit)="enviar()" novalidate>
          <p class="eyebrow">Registro</p>
          <h1>Crea tu cuenta</h1>
          <p class="sub">Con tu número de documento iniciarás sesión.</p>
          @if (error()) { <div class="alerta error" role="alert"><mat-icon>error</mat-icon>{{ error() }}</div> }

          <div class="fila">
            <mat-form-field appearance="outline">
              <mat-label>Tipo</mat-label>
              <mat-select formControlName="tipoDocumento">
                <mat-option value="DNI">DNI</mat-option>
                <mat-option value="CE">Carné de extranjería</mat-option>
              </mat-select>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>N.º de documento</mat-label>
              <input matInput formControlName="numeroDocumento" [maxlength]="form.value.tipoDocumento === 'DNI' ? 8 : 12" />
              <mat-error>{{ msg('numeroDocumento') }}</mat-error>
            </mat-form-field>
          </div>
          <div class="fila">
            <mat-form-field appearance="outline">
              <mat-label>Nombres</mat-label>
              <input matInput formControlName="nombres" autocomplete="given-name" />
              <mat-error>{{ msg('nombres') }}</mat-error>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Apellidos</mat-label>
              <input matInput formControlName="apellidos" autocomplete="family-name" />
              <mat-error>{{ msg('apellidos') }}</mat-error>
            </mat-form-field>
          </div>
          <div class="fila">
            <mat-form-field appearance="outline">
              <mat-label>Fecha de nacimiento</mat-label>
              <input matInput [matDatepicker]="dp" formControlName="fechaNacimiento" [max]="hoy" />
              <mat-datepicker-toggle matSuffix [for]="dp" />
              <mat-datepicker #dp startView="multi-year" />
              <mat-error>{{ msg('fechaNacimiento') }}</mat-error>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Celular</mat-label>
              <input matInput formControlName="celular" inputmode="numeric" maxlength="9" autocomplete="tel" />
              <mat-error>{{ msg('celular') }}</mat-error>
            </mat-form-field>
          </div>
          <mat-form-field appearance="outline">
            <mat-label>Correo</mat-label>
            <input matInput formControlName="correo" type="email" autocomplete="email" />
            <mat-error>{{ msg('correo') }}</mat-error>
          </mat-form-field>
          <div class="fila">
            <mat-form-field appearance="outline">
              <mat-label>Contraseña</mat-label>
              <input matInput type="password" formControlName="contrasena" autocomplete="new-password" />
              <mat-hint>Mínimo 8 caracteres</mat-hint>
              <mat-error>{{ msg('contrasena') }}</mat-error>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Confirmar contraseña</mat-label>
              <input matInput type="password" formControlName="confirmacion" autocomplete="new-password" />
              <mat-error>{{ msg('confirmacion') }}</mat-error>
            </mat-form-field>
          </div>

          <button mat-flat-button class="enviar" [disabled]="cargando()">
            @if (cargando()) { <mat-spinner diameter="22" /> } @else { Crear cuenta }
          </button>
          <p class="pie">¿Ya tienes cuenta? <a routerLink="/login">Inicia sesión</a></p>
        </form>
      </section>
    </div>
  `,
  styleUrl: '../auth.scss',
})
export class Registro {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly hoy = new Date();
  protected readonly cargando = signal(false);
  protected readonly error = signal('');
  private readonly servidor = signal<Record<string, string>>({});

  protected readonly form = inject(FormBuilder).nonNullable.group(
    {
      tipoDocumento: ['DNI' as 'DNI' | 'CE', Validators.required],
      numeroDocumento: ['', Validators.required],
      nombres: ['', [Validators.required, Validators.maxLength(100)]],
      apellidos: ['', [Validators.required, Validators.maxLength(100)]],
      fechaNacimiento: [null as Date | null, [Validators.required, fechaPasada]],
      celular: ['', [Validators.required, Validators.pattern(CELULAR)]],
      correo: ['', [Validators.required, Validators.pattern(CORREO), Validators.maxLength(150)]],
      contrasena: ['', [Validators.required, Validators.minLength(8)]],
      confirmacion: ['', Validators.required],
    },
    { validators: [documentoValido, coinciden('contrasena', 'confirmacion')] },
  );

  private static readonly MENSAJES: Record<string, string> = {
    numeroDocumento: 'DNI de 8 dígitos o CE de 9 a 12 caracteres.',
    nombres: 'Ingresa tus nombres.',
    apellidos: 'Ingresa tus apellidos.',
    fechaNacimiento: 'Ingresa una fecha de nacimiento anterior a hoy.',
    celular: 'Ingresa 9 dígitos que empiecen con 9.',
    correo: 'Ingresa un correo válido.',
    contrasena: 'La contraseña debe tener al menos 8 caracteres.',
    confirmacion: 'Las contraseñas no coinciden.',
  };

  protected msg(campo: string) {
    const control = this.form.get(campo);
    if (control?.hasError('servidor')) return this.servidor()[campo];
    if (campo === 'confirmacion' && control?.hasError('required')) return 'Confirma tu contraseña.';
    return Registro.MENSAJES[campo];
  }

  async enviar() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.cargando.set(true);
    this.error.set('');
    try {
      const v = this.form.getRawValue();
      await this.auth.registrar({ ...v, fechaNacimiento: aIso(v.fechaNacimiento!) });
      await this.router.navigate(['/login'], { queryParams: { registrado: 1 } });
    } catch (e) {
      const err = leerError(e);
      this.error.set(err.message);
      this.servidor.set(err.errors ?? {});
      for (const campo of Object.keys(err.errors ?? {})) {
        this.form.get(campo)?.setErrors({ servidor: true });
        this.form.get(campo)?.markAsTouched();
      }
    } finally {
      this.cargando.set(false);
    }
  }
}
