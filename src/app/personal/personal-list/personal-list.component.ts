import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';

import { Personal } from '../personal';
import { PersonalService } from '../personal.service';

@Component({
  selector: 'app-personal-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatTooltipModule,
    MatProgressSpinnerModule,
    MatFormFieldModule,
    MatSelectModule,
  ],
  templateUrl: './personal-list.component.html',
  styleUrl: './personal-list.component.css'
})
export class PersonalListComponent implements OnInit {
  dataSource = new MatTableDataSource<Personal>([]);
  private allData: Personal[] = [];

  selectedWorkshop: string | null = null;

  displayedColumns = [
    'dni', 'nsa', 'nombre', 'apellido', 'workshop',
    'fecha_nacimiento', 'email', 'telefono', 'fecha_ingreso',
    'estado', 'acciones'
  ];

  constructor(private personalService: PersonalService) {}

  ngOnInit(): void { this.reloadData(); }

  get workshops(): string[] {
    const set = new Set(this.allData.map(p => p.workshop).filter(w => !!w));
    return Array.from(set).sort();
  }

  get filtroActivo(): boolean {
    return this.selectedWorkshop !== null;
  }

  reloadData(): void {
    this.personalService.getPersonalList().subscribe({
      next: data => {
        this.allData = data;
        this.applyFilter();
      },
      error: err => console.error(err)
    });
  }

  applyFilter(): void {
    if (this.selectedWorkshop) {
      this.dataSource.data = this.allData.filter(p => p.workshop === this.selectedWorkshop);
    } else {
      this.dataSource.data = [...this.allData];
    }
  }

  clearFilter(): void {
    this.selectedWorkshop = null;
    this.dataSource.data = [...this.allData];
  }

  deletePersonal(id: number): void {
    this.personalService.deletePersonal(id).subscribe({
      next: () => this.reloadData(),
      error: err => console.error(err)
    });
  }

  getStatusClass(estado: string): string {
    const e = (estado || '').toLowerCase();
    if (e === 'activo')   return 'chip-active';
    if (e === 'inactivo') return 'chip-inactive';
    return 'chip-default';
  }
}
