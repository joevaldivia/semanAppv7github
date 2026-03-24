import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Personal } from '../personal';
import { Observable } from 'rxjs';
import { PersonalService } from '../personal.service';

// Angular Material
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatCardModule } from '@angular/material/card';
import { MatSnackBarModule } from '@angular/material/snack-bar';

@Component({
  selector: 'app-personal-list',
  standalone: true,
  
  imports: [ 
    CommonModule,
    RouterModule
    ],
  templateUrl: './personal-list.component.html',
  styleUrl: './personal-list.component.css'
})
export class PersonalListComponent implements OnInit{
personal!: Observable<Personal[]> ;

  constructor(private personalService: PersonalService) {}

  ngOnInit() {
    this.reloadData();
  }

  reloadData() {
    this.personal = this.personalService.getPersonalList();
  }

  deletePersonal(id: number) {
    this.personalService.deletePersonal(id)
      .subscribe(
        data => {
          console.log(data);
          this.reloadData();
        },
        error => console.log(error));
  }

  updatePersonal(id: number, value: any) {
    this.personalService.updatePersonal(id, value)
      .subscribe(
        data => {
          console.log(data);
          this.reloadData();
        },
        error => console.log(error));
  }

}