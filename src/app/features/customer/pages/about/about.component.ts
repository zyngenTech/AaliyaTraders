import { Component, OnInit, inject } from '@angular/core';
import { SettingsService } from '../../../../core/services/settings.service';
import { ShopInfo } from '../../../../core/models/models';
import { ImgSizePipe } from '../../../../shared/img-size.pipe';

const DEFAULT_SHOP_INFO: ShopInfo = {
  shopName: 'AaliyaTraders',
  description:
    'AaliyaTraders brings trusted daily essentials to your village — quality groceries, fair prices, and doorstep delivery.',
  email: '',
  phone: '',
  address: '',
  photoUrl: '',
};

@Component({
  standalone: true,
  imports: [ImgSizePipe],
  templateUrl: './about.component.html',
  styleUrls: ['../../store-shared.css'],
})
export class AboutComponent implements OnInit {
  private settingsApi = inject(SettingsService);

  shop: ShopInfo = DEFAULT_SHOP_INFO;

  ngOnInit(): void {
    this.settingsApi.getShopInfo().subscribe({
      next: (info) => {
        if (info) this.shop = info;
      },
      error: (error) => console.error('[AboutComponent] Could not load shop info:', error),
    });
  }
}
