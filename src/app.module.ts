import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { MailModule } from './mail/mail.module';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MailerModule } from '@nestjs-modules/mailer';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    MailerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config : ConfigService) => ({
        transport: {
          host: '127.0.0.1',
          port: 10016,
          secure: false,
          // auth:{
          //   user: config.get<string>('MAIL_USER'),
          //   pass: config.get<string>('MAIL_PASS')
          // },
        },
        defaults: {
          from: `"Mon partage sur l'envoie de mail " <${config.get<string>('MAIL_USER')}>`,
        }
      })
    }),
    MailModule
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
