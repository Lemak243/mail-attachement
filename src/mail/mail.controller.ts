import { Body, Controller, Post, UploadedFiles, UseInterceptors, BadRequestException } from '@nestjs/common';
import { MailService } from './mail.service';
import {  FilesInterceptor } from '@nestjs/platform-express';

@Controller('mail')
export class MailController {
    constructor(
        private readonly mailService: MailService
    ) {}

    @Post()
    @UseInterceptors(FilesInterceptor('images'))
    sendMail(
        @Body() body: { email: string, subject: string, content: string, images: string },
        @UploadedFiles() files:Array<Express.Multer.File>
    ){
        const images = files ?? [];

        if(images.length === 0){
            throw new BadRequestException('Au moins une image est obligatoire pour envoyer le diagnostic...');
        }

        return this.mailService.sendMail(body.email, body.subject, body.content, images);
    }
}
