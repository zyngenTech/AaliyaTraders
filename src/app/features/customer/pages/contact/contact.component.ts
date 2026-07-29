import { Component, OnInit, inject } from '@angular/core';
import { SettingsService } from '../../../../core/services/settings.service';
import { ShopInfo } from '../../../../core/models/models';

const DEFAULT_SHOP_INFO: ShopInfo = {
  shopName: 'AaliyaTraders',
  description: 'For assistance, contact your local store team.',
  email: '',
  phone: '',
  address: '',
  photoUrl: '',
};

@Component({
  standalone: true,
  templateUrl: './contact.component.html',
  styleUrls: ['../../store-shared.css'],
})
export class ContactComponent implements OnInit {
  private settingsApi = inject(SettingsService);

  shop: ShopInfo = DEFAULT_SHOP_INFO;

  ngOnInit(): void {
    this.settingsApi.getShopInfo().subscribe({
      next: (info) => {
        if (info) this.shop = info;
      },
      error: (error) => console.error('[ContactComponent] Could not load shop info:', error),
    });
  }
}
