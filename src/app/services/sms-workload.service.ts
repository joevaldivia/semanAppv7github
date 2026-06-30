import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface SectionWorkload {
  name: string;
  scheduledHours: number;
  executedHours: number;
  remainingHours: number;
  deviation: number;
  executedPercent: number;
  easaHours: number;
  nonEasaHours: number;
  status: 'WITHIN_LIMIT' | 'WARNING' | 'OVERLOAD';
}

export interface WorkloadSummary {
  mesLabel: string;
  periodo: string;
  gerencia: string;
  scheduledHours: number;
  executedHours: number;
  remainingHours: number;
  workloadDeviation: number;
  executedPercent: number;
  easaHours: number;
  nonEasaHours: number;
  easaPercent: number;
  nonEasaPercent: number;
  complianceStatus: 'WITHIN_LIMIT' | 'WARNING' | 'OVERLOAD';
  complianceMessage: string;
  sections: SectionWorkload[];
  lastUpdated: string;
}

@Injectable({ providedIn: 'root' })
export class SmsWorkloadService {

  private readonly apiUrl = '/api/v1/sms-workload';

  constructor(private http: HttpClient) {}

  getWorkload(inicio: string, fin: string, gerencia: string): Observable<WorkloadSummary> {
    const params = new HttpParams()
      .set('inicio', inicio)
      .set('fin', fin)
      .set('gerencia', gerencia);
    return this.http.get<WorkloadSummary>(this.apiUrl, { params });
  }

  getGerencias(): Observable<string[]> {
    return this.http.get<string[]>(`${this.apiUrl}/gerencias`);
  }
}
