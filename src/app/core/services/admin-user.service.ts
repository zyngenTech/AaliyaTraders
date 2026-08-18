import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { FirestoreHelper } from './firestore-helper.service';
import { AdminUser } from '../models/models';

@Injectable({ providedIn: 'root' })
export class AdminUserService {
  private db = inject(FirestoreHelper);
  private path = 'admins';

  // All admins, so the "Admin management" screen can show who has access.
  list(): Observable<AdminUser[]> {
    return this.db.list(this.path);
  }

  // Grants admin access to an existing Firebase Auth account. The account
  // must already exist (the person registers as a customer first, or an
  // existing admin shares their uid) — this app has no server-side Admin
  // SDK, so a brand-new Auth account can't be created from here.
  add(uid: string, name: string, email: string): Observable<boolean> {
    return this.db.set(this.path, uid, { uid, name, email, role: 'admin' });
  }

  remove(uid: string): Observable<boolean> {
    return this.db.remove(this.path, uid);
  }
}
