import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { HorasHombre } from '../../models/horashombre';
import { Observable } from 'rxjs';
import { HorashombreService } from '../../services/horashombre.service';

@Component({
  selector: 'app-horas-hombre-list',
  standalone: true,
  imports: [CommonModule,RouterModule],
  templateUrl: './horas-hombre-list.component.html',
  styleUrl: './horas-hombre-list.component.css'
})
export class HorasHombreListComponent {
 horashombres!:  Observable<HorasHombre[]>;

 constructor(private horashombreService: HorashombreService) {}

 ngOnInit() {
    this.reloadData();
  }

  reloadData() {
    this.horashombres = this.horashombreService.getHorasHombreList();
  }

  deleteHorasHombre(id: number) {
    this.horashombreService.deleteHorasHombre(id)
      .subscribe(
        data => {
          console.log(data);
          this.reloadData();
        },
        error => console.log(error));
  }

   updateHorasHombre(id: number, value: any) {
    this.horashombreService.updateHorasHombre(id, value)
      .subscribe(
        data => {
          console.log(data);
          this.reloadData();
        },
        error => console.log(error));
  }
}
