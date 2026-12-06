import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { FormMainComponent } from './components/form-main/form-main.component';

@Component({
    selector: 'app-root',
    imports: [RouterOutlet, FormMainComponent],
    templateUrl: './app.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './app.component.scss'
})
export class AppComponent {
  title = 'angular-acceleration';
}
