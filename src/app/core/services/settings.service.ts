import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { FirestoreHelper } from './firestore-helper.service';
import { HomeBanner, ShopInfo } from '../models/models';

const BANNER_ID = 'homeBanner';
const SHOP_INFO_ID = 'shopInfo';

// The storefront hero banner and the shop's contact details are each a
// single well-known document rather than a collection — there's only ever
// one of each, so there's nothing to list or delete.
@Injectable({ providedIn: 'root' })
export class SettingsService {
  private db = inject(FirestoreHelper);
  private path = 'settings';

  getBanner(): Observable<HomeBanner | null> {
    return this.db.get(this.path, BANNER_ID);
  }

  // Upsert: always writes the SAME document, so saving again just updates it.
  saveBanner(banner: Partial<HomeBanner>): Observable<boolean> {
    return this.db.set(this.path, BANNER_ID, banner, true);
  }

  getShopInfo(): Observable<ShopInfo | null> {
    return this.db.get(this.path, SHOP_INFO_ID);
  }

  saveShopInfo(info: Partial<ShopInfo>): Observable<boolean> {
    return this.db.set(this.path, SHOP_INFO_ID, info, true);
  }
}
