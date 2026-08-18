export class MailModel {
    constructor(
        public email: string,
        public subject: string,
        public content: string,
        public images: File[]
    ){}
}
