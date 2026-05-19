import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { adminRouteGuard } from '../core/guards/admin-route.guard';
import { AdminComponent } from './admin/admin.component';
import { DashboardComponent } from './dashboard/dashboard.component';
import { EntriesComponent } from './entries/entries.component';
import { StatsComponent } from './stats/stats.component';
import { ValidationComponent } from './validation/validation.component';

const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: DashboardComponent },
  { path: 'entries', component: EntriesComponent },
  { path: 'validation', component: ValidationComponent, canActivate: [adminRouteGuard] },
  { path: 'stats', component: StatsComponent, canActivate: [adminRouteGuard] },
  { path: 'admin', component: AdminComponent, canActivate: [adminRouteGuard] },
  { path: '**', redirectTo: 'dashboard' },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule],
})
export class MainRoutingModule {}
