import { Injectable } from '@angular/core';

export interface Toast {
  text: string;
  kind: 'success' | 'danger' | 'info' | 'warning';
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  // Plain property — read it directly in the template.
  toast: Toast | null = null;

  show(text: string, kind: Toast['kind'] = 'info'): void {
    console.log('[NotificationService] Showing toast');
    this.toast = { text, kind };
    setTimeout(() => {
      this.toast = null;
    }, 3500);
  }
}
