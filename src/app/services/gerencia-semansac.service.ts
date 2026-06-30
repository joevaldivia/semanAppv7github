import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { GerenciaSemansac } from '../models/gerencia-semansac';

@Injectable({ providedIn: 'root' })
export class GerenciaSemansacService {

  private apiUrl = '/api/v1/gerencias';

  constructor(private http: HttpClient) {}

  getAll(): Observable<GerenciaSemansac[]> {
    return this.http.get<GerenciaSemansac[]>(this.apiUrl);
  }

  create(gerencia: GerenciaSemansac): Observable<GerenciaSemansac> {
    return this.http.post<GerenciaSemansac>(this.apiUrl, gerencia);
  }

  update(id: number, gerencia: GerenciaSemansac): Observable<GerenciaSemansac> {
    return this.http.put<GerenciaSemansac>(`${this.apiUrl}/${id}`, gerencia);
  }

  delete(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`, { responseType: 'text' });
  }
}
