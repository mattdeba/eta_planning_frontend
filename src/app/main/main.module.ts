import { NgModule } from '@angular/core';
import { MainComponent } from './main.component';
import { MainRoutingModule } from './main-routing.module';
import { AdminComponent } from './admin/admin.component';
import { DashboardComponent } from './dashboard/dashboard.component';
import { EntriesComponent } from './entries/entries.component';
import { StatsComponent } from './stats/stats.component';
import { ValidationComponent } from './validation/validation.component';
import { SharedModule } from '../shared/shared.module';

@NgModule({
  declarations: [
    MainComponent,
    DashboardComponent,
    EntriesComponent,
    ValidationComponent,
    StatsComponent,
    AdminComponent,
  ],
  imports: [SharedModule, MainRoutingModule],
  exports: [MainComponent],
})
export class MainModule {}
