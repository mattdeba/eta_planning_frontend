import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { CalendarModule } from 'primeng/calendar';
import { DialogModule } from 'primeng/dialog';
import { DropdownModule } from 'primeng/dropdown';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputSwitchModule } from 'primeng/inputswitch';
import { InputTextModule } from 'primeng/inputtext';
import { InputTextareaModule } from 'primeng/inputtextarea';
import { MultiSelectModule } from 'primeng/multiselect';
import { PasswordModule } from 'primeng/password';
import { RippleModule } from 'primeng/ripple';
import { SelectButtonModule } from 'primeng/selectbutton';
import { TableModule } from 'primeng/table';
import { TabViewModule } from 'primeng/tabview';
import { TagModule } from 'primeng/tag';
import { ToolbarModule } from 'primeng/toolbar';
import { TooltipModule } from 'primeng/tooltip';
import { TimeEntryDialogComponent } from './dialogs/time-entry-dialog/time-entry-dialog.component';
import { AdminDialogComponent } from './dialogs/admin-dialog/admin-dialog.component';

const PRIME_MODULES = [
  ButtonModule,
  CalendarModule,
  DialogModule,
  DropdownModule,
  InputNumberModule,
  InputSwitchModule,
  InputTextModule,
  InputTextareaModule,
  MultiSelectModule,
  PasswordModule,
  RippleModule,
  SelectButtonModule,
  TableModule,
  TabViewModule,
  TagModule,
  ToolbarModule,
  TooltipModule,
];

@NgModule({
  declarations: [TimeEntryDialogComponent, AdminDialogComponent],
  imports: [CommonModule, FormsModule, ReactiveFormsModule, ...PRIME_MODULES],
  exports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    TimeEntryDialogComponent,
    AdminDialogComponent,
    ...PRIME_MODULES,
  ],
})
export class SharedModule {}
