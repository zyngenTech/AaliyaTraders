import { Component, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { AsyncPipe } from '@angular/common';
import { User } from '@angular/fire/auth';
import { CartService } from '../../../core/services/cart.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  standalone: true,
  imports: [RouterLink, RouterOutlet, AsyncPipe],
  templateUrl: './store-layout.component.html',
  styleUrls: ['../store-shared.css'],
})
export class StoreLayoutComponent {
  // Shared header/footer for every customer page. The cart badge
  // just reads the shared CartService directly.
  readonly cart = inject(CartService);
  private auth = inject(AuthService);

  // Live auth state, read straight in the template with the async pipe —
  // no manual subscribe/unsubscribe needed here.
  readonly user$ = this.auth.authState$;

  // "Hi, <username>" in the header — prefer the account display name,
  // fall back to the part of the email before the @ if none was set.
  firstName(user: User): string {
    const name = user.displayName?.trim() || user.email?.split('@')[0] || 'there';
    return name.split(' ')[0];
  }
}
