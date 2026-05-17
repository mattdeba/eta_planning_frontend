import { HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable()
export class BaseUrlInterceptor implements HttpInterceptor {
  intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    if (/^https?:\/\//.test(request.url)) {
      return next.handle(request);
    }
    const url = `${environment.baseUrl}/${request.url.replace(/^\/+/, '')}`;
    return next.handle(request.clone({ url }));
  }
}
