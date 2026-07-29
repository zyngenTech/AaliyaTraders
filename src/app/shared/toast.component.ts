import { Component, inject } from '@angular/core';
import { NotificationService } from '../core/services/notification.service';

@Component({
  selector: 'app-toast',
  template: `
    @if (note.toast; as t) {
      <div class="toast-box text-bg-{{ t.kind }}">{{ t.text }}</div>
    }
  `,
})
export class ToastComponent {
  note = inject(NotificationService);
}
