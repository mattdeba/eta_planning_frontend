import { Component, EventEmitter, Output } from '@angular/core';
import { MessageService } from 'primeng/api';
import { AuthService } from '../data/auth.service';

@Component({
  selector: 'app-register',
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.scss'],
})
export class RegisterComponent {
  @Output() backToLogin = new EventEmitter<void>();

  public email = '';
  public etaName = '';
  public password = '';
  public passwordConfirmation = '';
  public loading = false;

  private readonly emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  constructor(
    private readonly auth: AuthService,
    private readonly messages: MessageService,
  ) {}

  submit(): void {
    const email = this.email.trim().toLowerCase();
    const etaName = this.etaName.trim();

    if (!this.emailPattern.test(email)) {
      this.messages.add({
        severity: 'warn',
        summary: 'Email invalide',
        detail: 'Saisissez une adresse email valide.',
      });
      return;
    }

    if (etaName.length < 2) {
      this.messages.add({
        severity: 'warn',
        summary: 'Nom ETA invalide',
        detail: "Le nom de l'ETA doit contenir au moins 2 caracteres.",
      });
      return;
    }

    if (this.password.length < 8) {
      this.messages.add({
        severity: 'warn',
        summary: 'Mot de passe trop court',
        detail: 'Le mot de passe doit contenir au moins 8 caracteres.',
      });
      return;
    }

    if (this.password !== this.passwordConfirmation) {
      this.messages.add({
        severity: 'warn',
        summary: 'Confirmation incorrecte',
        detail: 'Les deux mots de passe ne correspondent pas.',
      });
      return;
    }

    this.loading = true;
    this.auth.register({ email, password: this.password, etaName }).subscribe({
      next: () => (this.loading = false),
      error: (err) => {
        this.loading = false;
        this.messages.add({
          severity: 'error',
          summary: 'Inscription impossible',
          detail: err?.error?.message || err.message,
        });
      },
    });
  }
}
