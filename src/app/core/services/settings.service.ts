import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { shareReplay, tap } from 'rxjs/operators';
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

  // Both documents are read by several independent places (Home, the
  // footer on every customer page, About, Admin) — cache each so only the
  // first request in a visit actually hits Firestore.
  private bannerCache: Observable<HomeBanner | null> | null = null;
  private shopInfoCache: Observable<ShopInfo | null> | null = null;

  getBanner(): Observable<HomeBanner | null> {
    if (!this.bannerCache) {
      this.bannerCache = this.db.get(this.path, BANNER_ID).pipe(shareReplay({ bufferSize: 1, refCount: false }));
    }
    return this.bannerCache;
  }

  // Upsert: always writes the SAME document, so saving again just updates it.
  saveBanner(banner: Partial<HomeBanner>): Observable<boolean> {
    return this.db.set(this.path, BANNER_ID, banner, true).pipe(tap((ok) => ok && (this.bannerCache = null)));
  }

  getShopInfo(): Observable<ShopInfo | null> {
    if (!this.shopInfoCache) {
      this.shopInfoCache = this.db.get(this.path, SHOP_INFO_ID).pipe(shareReplay({ bufferSize: 1, refCount: false }));
    }
    return this.shopInfoCache;
  }

  saveShopInfo(info: Partial<ShopInfo>): Observable<boolean> {
    return this.db.set(this.path, SHOP_INFO_ID, info, true).pipe(tap((ok) => ok && (this.shopInfoCache = null)));
  }
}
