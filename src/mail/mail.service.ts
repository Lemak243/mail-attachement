import { MailerService } from '@nestjs-modules/mailer';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type {} from 'multer'; 

@Injectable()
export class MailService {
    constructor(
        private readonly mailerService: MailerService,
        private readonly configService: ConfigService
    ) {}

    async sendMail(email: string, subject: string, content: string, images:Express.Multer.File[]) {
        await this.mailerService.sendMail({
            to: this.configService.get<string>('MAIL_USER'),
            subject: subject,
            html: `
                <p> ${content} </p>
                `,

            attachments: images.map((image)=>({
                filename: image.originalname,
                content: image.buffer,
                contentType: image.mimetype 
            }))
        });
    }
}
