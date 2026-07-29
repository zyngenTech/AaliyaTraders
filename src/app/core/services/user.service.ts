import { Injectable, inject } from '@angular/core';
import { serverTimestamp } from '@angular/fire/firestore';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { FirestoreHelper } from './firestore-helper.service';
import { UserProfile } from '../models/models';

@Injectable({ providedIn: 'root' })
export class UserService {
  private db = inject(FirestoreHelper);
  private path = 'users';

  // Fetch the signed-in customer's saved profile. Emits null if they
  // haven't saved one yet, or if the call fails.
  get(uid: string): Observable<UserProfile | null> {
    return this.db.get(this.path, uid);
  }

  // Admin-only: every saved customer profile, newest first. Sorted on the
  // client rather than with a Firestore orderBy — older profiles saved
  // before `createdAt` was tracked don't have that field, and Firestore's
  // orderBy silently drops any document missing the sort field, which is
  // exactly what made the Customers page look empty.
  list(): Observable<UserProfile[]> {
    return this.db.list(this.path, []).pipe(
      map((users) =>
        [...users].sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0)),
      ),
    );
  }

  // Create or update the profile — always at the SAME document (the doc id
  // is the user's uid), and with `merge: true` so saving again just updates
  // the fields you pass in rather than wiping out the rest. This is the
  // "save once, reuse the same profile every time after" behaviour.
  // `isNew` stamps `createdAt` only the very first time, so the "joined"
  // date shown on the admin Customers page stays accurate on later edits.
  save(uid: string, profile: Partial<UserProfile>, isNew = false): Observable<boolean> {
    const data: any = { ...profile, uid };
    if (isNew) data.createdAt = serverTimestamp();
    return this.db.set(this.path, uid, data, true);
  }
}
