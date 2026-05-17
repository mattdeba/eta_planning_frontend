import { Component, OnInit } from '@angular/core';
import { AuthService, User } from './data/auth.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
})
export class AppComponent implements OnInit {
  public user: User | null = null;
  public loading = true;

  constructor(public readonly auth: AuthService) {}

  ngOnInit(): void {
    this.auth.user$.subscribe((user) => (this.user = user));
    this.auth.loading$.subscribe((loading) => (this.loading = loading));
    this.auth.load();
  }
}
