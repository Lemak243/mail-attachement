# Envoyer un e-mail avec des images dans NestJS

Pour un projet personnel, j’ai eu besoin de créer une API capable de recevoir un message avec une ou plusieurs images, puis d’envoyer le tout par e-mail. J’ai choisi NestJS pour construire le back-end et `@nestjs-modules/mailer` pour gérer l’envoi.

Dans cet article, je vous montre simplement comment fonctionne cette fonctionnalité, depuis la réception du formulaire jusqu’à l’envoi des pièces jointes.

## Le fonctionnement général

La fonctionnalité repose sur trois éléments simples :

- un contrôleur qui reçoit les données et les fichiers ;
- un service qui prépare et envoie l’e-mail ;
- un module qui regroupe ces deux composants.

Le client envoie une requête `POST` vers `/mail` au format `multipart/form-data`. Elle contient l’adresse e-mail, le sujet, le message et les images. Le contrôleur vérifie qu’au moins une image est présente, puis confie l’envoi au service.

## Recevoir plusieurs images dans le contrôleur

Pour intercepter les fichiers envoyés par le client, j’utilise `FilesInterceptor` fourni par `@nestjs/platform-express` :

```ts
// Cette route répond aux requêtes POST envoyées vers /mail.
@Post()
// FilesInterceptor récupère tous les fichiers du champ "images".
@UseInterceptors(FilesInterceptor('images'))
sendMail(
  // @Body récupère les champs texte du formulaire.
  @Body() body: {
    email: string;
    subject: string;
    content: string;
    images: string;
  },
  // @UploadedFiles récupère les images chargées en mémoire par Multer.
  @UploadedFiles() files: Array<Express.Multer.File>,
) {
  // Si files est indéfini, on utilise un tableau vide.
  const images = files ?? [];

  // Dans mon cas, au moins une image est nécessaire.
  if (images.length === 0) {
    throw new BadRequestException(
      'Au moins une image est obligatoire pour envoyer le diagnostic...',
    );
  }

  // Le contrôleur transmet les données au service d'envoi.
  return this.mailService.sendMail(
    body.email,
    body.subject,
    body.content,
    images,
  );
}
```

Le nom `images` passé à `FilesInterceptor` doit correspondre au nom du champ utilisé dans le formulaire. Les fichiers reçus sont représentés par des objets `Express.Multer.File`. Ils donnent notamment accès :

- au nom original du fichier avec `originalname` ;
- à son type MIME avec `mimetype` ;
- à son contenu binaire avec `buffer`.

La ligne `files ?? []` permet simplement d’obtenir un tableau vide si aucun fichier n’a été envoyé. L’API peut alors retourner une erreur HTTP 400 claire grâce à `BadRequestException`.

## Transformer les images en pièces jointes

Le contrôleur transmet ensuite les données au `MailService`. Celui-ci utilise `MailerService` pour envoyer l’e-mail et `ConfigService` pour lire les variables de configuration.

```ts
@Injectable()
export class MailService {
  constructor(
    // Service fourni par @nestjs-modules/mailer.
    private readonly mailerService: MailerService,
    // Service utilisé pour lire les variables d'environnement.
    private readonly configService: ConfigService,
  ) {}

  async sendMail(
    email: string,
    subject: string,
    content: string,
    images: Express.Multer.File[],
  ) {
    // Création et envoi de l'e-mail.
    await this.mailerService.sendMail({
      // Le message est envoyé à l'adresse configurée dans MAIL_USER.
      to: this.configService.get<string>('MAIL_USER'),
      subject,
      // Le contenu du formulaire devient le corps HTML de l'e-mail.
      html: `<p>${content}</p>`,
      // Chaque image reçue est transformée en pièce jointe.
      attachments: images.map((image) => ({
        // Nom original du fichier.
        filename: image.originalname,
        // Contenu binaire de l'image.
        content: image.buffer,
        // Type du fichier, par exemple image/jpeg.
        contentType: image.mimetype,
      })),
    });
  }
}
```

La partie la plus importante se trouve dans `attachments`. La méthode `map` transforme chaque image reçue en une pièce jointe que Nodemailer peut envoyer :

- `filename` conserve le nom du fichier ;
- `content` contient ses données binaires ;
- `contentType` indique son format, par exemple `image/jpeg` ou `image/png`.

Dans cette version, le destinataire vient de la variable d’environnement `MAIL_USER`. C’est pratique pour un formulaire de contact destiné au propriétaire du site. Pour pouvoir répondre facilement au visiteur, on peut aussi utiliser son adresse dans l’option `replyTo` :

```ts
await this.mailerService.sendMail({
  // Adresse qui reçoit tous les messages du formulaire.
  to: this.configService.get<string>('MAIL_USER'),
  // Un clic sur "Répondre" utilisera l'adresse du visiteur.
  replyTo: email,
  subject,
  html: `<p>${content}</p>`,
  // Préparation des images en pièces jointes.
  attachments: images.map((image) => ({
    filename: image.originalname,
    content: image.buffer,
    contentType: image.mimetype,
  })),
});
```

## Configurer le transporteur d’e-mails

La connexion au serveur d’e-mails se configure dans le module principal. Pendant le développement, j’utilise un serveur SMTP local :

```ts
MailerModule.forRootAsync({
  // ConfigService sera disponible dans la fonction ci-dessous.
  inject: [ConfigService],
  useFactory: (config: ConfigService) => ({
    transport: {
      // Adresse du serveur SMTP local.
      host: '127.0.0.1',
      // Port utilisé par le serveur SMTP.
      port: 10016,
      // Pas de connexion TLS dans cet environnement local.
      secure: false,
    },
    defaults: {
      // Adresse affichée comme expéditeur par défaut.
      from: `"Mon partage sur l'envoi de mail" <${config.get<string>(
        'MAIL_USER',
      )}>`,
    },
  }),
});
```

`ConfigModule` est global : `ConfigService` peut donc être utilisé partout dans l’application. L’adresse `MAIL_USER` reste en dehors du code et peut facilement changer selon l’environnement.

En production, il faudra remplacer le serveur local par un véritable fournisseur SMTP et activer l’authentification avec des variables d’environnement, par exemple `MAIL_HOST`, `MAIL_PORT`, `MAIL_USER` et `MAIL_PASS`. Les identifiants ne doivent jamais être enregistrés directement dans le dépôt Git.

## Regrouper la fonctionnalité dans un module

Avec NestJS, chaque fonctionnalité peut avoir son propre module. Je regroupe donc le contrôleur et le service de messagerie dans `MailModule` :

```ts
@Module({
  // Reçoit les requêtes HTTP envoyées vers /mail.
  controllers: [MailController],
  // Contient la logique d'envoi des e-mails.
  providers: [MailService],
})
export class MailModule {}
```

Cette séparation garde le code lisible et facilite les futures modifications.

## Tester l’endpoint

La route peut être testée avec un outil comme Postman, Insomnia ou directement avec `curl` :

```bash
curl -X POST http://localhost:3000/mail \
  -F "email=visiteur@example.com" \
  -F "subject=Demande de diagnostic" \
  -F "content=Voici les images nécessaires au diagnostic." \
  -F "images=@./photo-1.jpg" \
  -F "images=@./photo-2.png"
```

Il est important d’utiliser exactement le même nom de champ, `images`, pour chaque fichier.

## Les améliorations à prévoir

Cette première version fonctionne, mais elle peut encore être améliorée :

- créer un DTO et utiliser `class-validator` pour contrôler l’adresse e-mail, le sujet et le contenu ;
- ajouter `replyTo: email` afin de pouvoir répondre directement à l’expéditeur ;
- limiter le nombre et la taille des fichiers reçus ;
- accepter uniquement certains types MIME, comme JPEG, PNG ou WebP ;
- échapper ou assainir le contenu avant de l’insérer dans le HTML de l’e-mail ;
- gérer les erreurs du serveur SMTP et retourner une réponse explicite au client ;
- déplacer l’hôte et le port SMTP dans les variables d’environnement ;
- ajouter des tests unitaires et des tests de bout en bout.

## Ce que je retiens

Ce projet m’a permis de comprendre tout le parcours d’une image dans NestJS : Multer la reçoit, le contrôleur la vérifie, le service la prépare et Nodemailer l’envoie comme pièce jointe.

J’ai aussi apprécié l’organisation proposée par NestJS. Le contrôleur s’occupe de la requête HTTP et le service gère l’e-mail. C’est une base simple et claire pour ajouter un formulaire de contact avec des pièces jointes à un site web.
