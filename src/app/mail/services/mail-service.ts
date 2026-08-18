import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { MailModel } from '../models/mail-model';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class MailService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:3000/mail';

  sendMail(mailData : {email: string, subject: string, content: string, images:File[]}): Observable<any> {

    const formData = new FormData;

    for(const image of mailData.images){
      formData.append('images', image);
    }
    
    formData.append('email', mailData.email);
    formData.append('subject', mailData.subject);
    formData.append('content', mailData.content);

    return this.http.post<MailModel>(this.apiUrl, formData);
  }
}
