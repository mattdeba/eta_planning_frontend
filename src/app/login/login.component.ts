import { Component } from '@angular/core';
import { MessageService } from 'primeng/api';
import { AuthService } from '../data/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
})
export class LoginComponent {
  public mode: 'login' | 'register' = 'login';
  public email = '';
  public password = '';
  public loading = false;

  constructor(
    public readonly auth: AuthService,
    private readonly messages: MessageService,
  ) {}

  submit(): void {
    this.loading = true;
    this.auth.login(this.email, this.password).subscribe({
      next: () => (this.loading = false),
      error: (err) => {
        this.loading = false;
        this.messages.add({
          severity: 'error',
          summary: 'Connexion impossible',
          detail: err?.error?.message || err.message,
        });
      },
    });
  }

  showRegister(): void {
    this.mode = 'register';
  }

  showLogin(): void {
    this.mode = 'login';
  }
}
