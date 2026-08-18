import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MailService } from '../../services/mail-service';

@Component({
  selector: 'app-mail',
  imports: [ReactiveFormsModule],
  templateUrl: './mail.html',
  styleUrl: './mail.scss',
})
export class Mail implements OnInit {

  protected form! : FormGroup;
  protected selectedFiles : File[] = [];

  private readonly formBuilder = inject(FormBuilder);
  private readonly mailService = inject(MailService);

  ngOnInit(): void{
    this.form = this.formBuilder.group({
      email: [null, [Validators.required, Validators.email]],
      subject: [null, Validators.required],
      content: [null, Validators.required],
      images: [null]
    });
  }

  protected onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;

    if(input.files && input.files.length > 0){
      this.selectedFiles = Array.from(input.files);
    }
  }

  submitForm():void{

    const mailData = {
      ...this.form.value,
      images: this.selectedFiles
    }

    this.mailService.sendMail(mailData).subscribe({
      next: ()=>{
        this.form.reset();
        this.selectedFiles = [];
      }
    });
  }
}
