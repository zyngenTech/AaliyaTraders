import { Component, OnInit, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { AsyncPipe } from '@angular/common';
import { User } from '@angular/fire/auth';
import { CartService } from '../../../core/services/cart.service';
import { AuthService } from '../../../core/services/auth.service';
import { SettingsService } from '../../../core/services/settings.service';
import { ShopInfo } from '../../../core/models/models';

@Component({
  standalone: true,
  imports: [RouterLink, RouterOutlet, AsyncPipe],
  templateUrl: './store-layout.component.html',
  styleUrls: ['../store-shared.css'],
})
export class StoreLayoutComponent implements OnInit {
  // Shared header/footer for every customer page. The cart badge
  // just reads the shared CartService directly.
  readonly cart = inject(CartService);
  private auth = inject(AuthService);
  private settingsApi = inject(SettingsService);

  // Live auth state, read straight in the template with the async pipe —
  // no manual subscribe/unsubscribe needed here.
  readonly user$ = this.auth.authState$;

  // Contact details shown in the footer (WhatsApp / email / Instagram) —
  // whatever the admin has saved under Settings → Shop info.
  shopInfo: ShopInfo | null = null;
  readonly currentYear = new Date().getFullYear();

  ngOnInit(): void {
    this.settingsApi.getShopInfo().subscribe({
      next: (info) => (this.shopInfo = info),
      error: (error) => console.error('[StoreLayoutComponent] Could not load shop info:', error),
    });
  }

  // "Hi, <username>" in the header — prefer the account display name,
  // fall back to the part of the email before the @ if none was set.
  firstName(user: User): string {
    const name = user.displayName?.trim() || user.email?.split('@')[0] || 'there';
    return name.split(' ')[0];
  }

  // wa.me needs digits only (country code + number, no +/spaces/dashes).
  whatsappLink(number: string): string {
    return `https://wa.me/${number.replace(/[^0-9]/g, '')}`;
  }

  // Admin can save either a bare username or a full profile URL.
  instagramLink(handle: string): string {
    const trimmed = handle.trim().replace(/^@/, '');
    return trimmed.startsWith('http') ? trimmed : `https://instagram.com/${trimmed}`;
  }
}
