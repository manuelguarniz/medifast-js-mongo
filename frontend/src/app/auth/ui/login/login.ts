import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../application/auth.service';
import { leerError } from '../../../shared/infrastructure/http/http';

/** P0 — Login por n.º de documento; el rol sale de la cuenta (RF07). */
@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  template: `
    <div class="shell">
      <section class="intro">
        <div class="marca"><span class="logo"><mat-icon>monitor_heart</mat-icon></span> MEDIFAST</div>
        <div class="detalle">
          <h2>Tu cita médica, sin llamadas ni esperas.</h2>
          <p>Elige la especialidad y el médico, reserva en línea, adjunta tu constancia de Yape y recibe tu confirmación al instante.</p>
          <ul>
            <li><mat-icon>event_available</mat-icon> Horarios disponibles en tiempo real</li>
            <li><mat-icon>timer</mat-icon> Tu horario queda apartado 15 minutos</li>
            <li><mat-icon>picture_as_pdf</mat-icon> Confirmación descargable en PDF</li>
          </ul>
        </div>
        <small class="detalle">Consultorio Medifast · Trujillo, Perú</small>
      </section>

      <section class="form-lado">
        <form class="form" [formGroup]="form" (ngSubmit)="enviar()">
          <p class="eyebrow">Bienvenido</p>
          <h1>Inicia sesión</h1>
          <p class="sub">Ingresa con tu número de documento (DNI o CE).</p>

          @if (aviso()) { <div class="alerta info"><mat-icon>info</mat-icon>{{ aviso() }}</div> }
          @if (error()) { <div class="alerta error" role="alert"><mat-icon>error</mat-icon>{{ error() }}</div> }

          <mat-form-field appearance="outline">
            <mat-label>N.º de documento</mat-label>
            <input matInput formControlName="numeroDocumento" autocomplete="username" inputmode="text" />
            <mat-icon matPrefix>badge</mat-icon>
            @if (form.controls.numeroDocumento.invalid && form.controls.numeroDocumento.touched) {
              <mat-error>Ingresa tu número de documento.</mat-error>
            }
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Contraseña</mat-label>
            <input matInput [type]="ver() ? 'text' : 'password'" formControlName="contrasena" autocomplete="current-password" />
            <mat-icon matPrefix>lock</mat-icon>
            <button mat-icon-button matSuffix type="button" (click)="ver.set(!ver())" [attr.aria-label]="ver() ? 'Ocultar' : 'Mostrar'">
              <mat-icon>{{ ver() ? 'visibility_off' : 'visibility' }}</mat-icon>
            </button>
            @if (form.controls.contrasena.invalid && form.controls.contrasena.touched) {
              <mat-error>Ingresa tu contraseña.</mat-error>
            }
          </mat-form-field>

          <button mat-flat-button class="enviar" [disabled]="cargando()">
            @if (cargando()) { <mat-spinner diameter="22" /> } @else { Ingresar }
          </button>

          <p class="pie">¿Primera vez? <a routerLink="/registro">Crea tu cuenta</a></p>
          <div class="demo">
            <strong>Datos de prueba</strong> · contraseña <code>Medifast2026</code><br />
            Médicos: DNI 10000001–10000009 · Pacientes: DNI 70000001–70000025, CE 001000026–001000030
          </div>
        </form>
      </section>
    </div>
  `,
  styleUrl: '../auth.scss',
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly ruta = inject(ActivatedRoute);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    numeroDocumento: ['', Validators.required],
    contrasena: ['', Validators.required],
  });
  protected readonly cargando = signal(false);
  protected readonly error = signal('');
  protected readonly ver = signal(false);
  protected readonly aviso = signal(this.mensajeInicial());

  private mensajeInicial() {
    const q = this.ruta.snapshot.queryParamMap;
    if (q.has('registrado')) return 'Tu cuenta fue creada. Ya puedes iniciar sesión.';
    if (q.get('sesion') === 'expirada') return 'Tu sesión venció. Inicia sesión de nuevo.';
    if (q.has('salir')) return 'Cerraste sesión correctamente.';
    return '';
  }

  async enviar() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.cargando.set(true);
    this.error.set('');
    this.aviso.set('');
    try {
      const { numeroDocumento, contrasena } = this.form.getRawValue();
      const usuario = await this.auth.login(numeroDocumento, contrasena);
      await this.router.navigateByUrl(this.auth.inicio(usuario.rol));
    } catch (e) {
      this.error.set(leerError(e).message);
    } finally {
      this.cargando.set(false);
    }
  }
}
