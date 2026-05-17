import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class ApiService {
  constructor(private readonly http: HttpClient) {}

  get<T>(url: string, params?: Record<string, any>): Observable<T> {
    let httpParams = new HttpParams();
    Object.entries(params || {}).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        httpParams = httpParams.set(key, String(value));
      }
    });
    return this.http.get<T>(url, { params: httpParams });
  }

  post<T>(url: string, body?: any): Observable<T> {
    return this.http.post<T>(url, body || {});
  }

  patch<T>(url: string, body?: any): Observable<T> {
    return this.http.patch<T>(url, body || {});
  }

  put<T>(url: string, body?: any): Observable<T> {
    return this.http.put<T>(url, body || {});
  }

  delete<T>(url: string, params?: Record<string, any>): Observable<T> {
    let httpParams = new HttpParams();
    Object.entries(params || {}).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        httpParams = httpParams.set(key, String(value));
      }
    });
    return this.http.delete<T>(url, { params: httpParams });
  }

  upload<T>(url: string, form: FormData): Observable<T> {
    return this.http.post<T>(url, form);
  }
}
