import { Injectable, inject } from '@angular/core';
import { Storage, ref, uploadBytes, getDownloadURL } from '@angular/fire/storage';
import { Observable, from } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';
import { NotificationService } from './notification.service';

const MAX_SIZE_BYTES = 5 * 1024 * 1024; // matches storage.rules

@Injectable({ providedIn: 'root' })
export class StorageService {
  private storage = inject(Storage);
  private note = inject(NotificationService);

  // Uploads an image under the given folder ("products" or "shop" — both
  // are admin-only per storage.rules) and resolves with its public
  // download URL, or null on failure (an error toast has already been
  // shown either way). Validated client-side too (type + size) so the
  // admin gets instant feedback instead of waiting on a round trip that
  // storage.rules would reject anyway.
  uploadImage(file: File, folder: 'products' | 'shop'): Observable<string | null> {
    if (!file.type.startsWith('image/')) {
      this.note.show('Please choose an image file.', 'danger');
      return new Observable((sub) => {
        sub.next(null);
        sub.complete();
      });
    }
    if (file.size > MAX_SIZE_BYTES) {
      this.note.show('Image is too large — please choose one under 5 MB.', 'danger');
      return new Observable((sub) => {
        sub.next(null);
        sub.complete();
      });
    }

    const path = `${folder}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const storageRef = ref(this.storage, path);
    console.log('[StorageService] Uploading image to', path);

    return from(uploadBytes(storageRef, file)).pipe(
      switchMap((snapshot) => from(getDownloadURL(snapshot.ref))),
      catchError((error) => {
        console.error('[StorageService] Image upload failed:', error);
        this.note.show('Image upload failed. Please try again.', 'danger');
        return new Observable<string | null>((sub) => {
          sub.next(null);
          sub.complete();
        });
      }),
    );
  }
}
