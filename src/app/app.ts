import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Mail } from "./mail/components/mail/mail";

@Component({
  selector: 'app-root',
  imports: [ Mail],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected readonly title = signal('fond');
}
