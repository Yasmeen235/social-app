import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-skeletons',
  templateUrl: './skeletons.html',
  styleUrls: ['./skeletons.css'],
  standalone: false
})
export class Skeletons {
  @Input() type: 'post' | 'comment' = 'post';
}
