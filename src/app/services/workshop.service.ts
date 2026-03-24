import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Workshop } from '../models/workshop'; // Ajusta la ruta

@Injectable({
  providedIn: 'root'
})
export class WorkshopService {
private apiUrl = 'http://localhost:8080/api/v1/manpowerres'; // Ajusta la URL
  constructor(private http: HttpClient) { }

   getWorkshops(): Observable<Workshop[]> {
    return this.http.get<Workshop[]>(this.apiUrl);
  }
}
