import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { User } from '@angular/fire/auth';
import { AuthService } from '../../../../core/services/auth.service';
import { UserService } from '../../../../core/services/user.service';
import { NotificationService } from '../../../../core/services/notification.service';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './profile.component.html',
  styleUrls: ['../../store-shared.css'],
})
export class ProfileComponent implements OnInit {
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private usersApi = inject(UserService);
  private note = inject(NotificationService);

  loading = false;
  saving = false;
  user: User | null = null;
  hasExistingProfile = false;

  // Flipkart-style profile page: opens in a read-only summary view, and
  // switches to the edit form only when the customer taps "Edit".
  editing = false;

  // If someone was sent here from another guarded page (e.g. /account/orders),
  // forward that same target through the login link so signing in from here
  // lands them back on the page they actually wanted, not just /account.
  get loginRedirect(): string {
    return this.route.snapshot.queryParamMap.get('redirect') || '/account';
  }

  get initials(): string {
    const name = this.profileForm.controls.name.value || this.user?.email || '';
    return name.trim().charAt(0).toUpperCase() || '?';
  }

  get addressLine(): string {
    const f = this.profileForm.getRawValue();
    const parts = [f.houseNumber, f.street, f.village].filter((p) => p?.trim());
    return parts.length ? parts.join(', ') : '';
  }

  profileForm = this.fb.nonNullable.group({
    name: ['', Validators.required],
    email: [{ value: '', disabled: true }],
    mobile: ['', [Validators.required, Validators.pattern(/^[6-9]\d{9}$/)]],
    village: [''],
    houseNumber: [''],
    street: [''],
    landmark: [''],
  });

  ngOnInit(): void {
    console.log('[ProfileComponent] Loading account page');
    // This page has no route guard — signed-out visitors land here too and
    // see a "log in for these benefits" prompt instead of their profile.
    this.auth.authState$.subscribe((user) => {
      this.user = user;
      if (user) {
        this.loadProfile(user.uid, user.email ?? '');
      } else {
        this.loading = false;
      }
    });
  }

  private loadProfile(uid: string, email: string): void {
    this.loading = true;
    this.usersApi.get(uid).subscribe({
      next: (profile) => {
        this.loading = false;
        this.hasExistingProfile = !!profile;
        // First-time visitors go straight into the form since there's
        // nothing to show yet; returning customers see the summary first.
        this.editing = !profile;
        this.profileForm.patchValue({
          name: profile?.name ?? this.user?.displayName ?? '',
          email,
          mobile: profile?.mobile ?? '',
          village: profile?.village ?? '',
          houseNumber: profile?.houseNumber ?? '',
          street: profile?.street ?? '',
          landmark: profile?.landmark ?? '',
        });
      },
      error: (error) => {
        console.error('[ProfileComponent] Could not load profile:', error);
        this.loading = false;
      },
    });
  }

  save(): void {
    console.log('[ProfileComponent] Saving profile');
    if (!this.user) return;
    if (this.profileForm.invalid) {
      console.error('[ProfileComponent] Profile form is invalid');
      this.profileForm.markAllAsTouched();
      this.note.show('Enter your name and a valid 10-digit mobile number.', 'danger');
      return;
    }

    const f = this.profileForm.getRawValue();
    this.saving = true;

    // Upsert: this always writes to the SAME document (keyed by uid), so
    // saving again just updates it rather than creating a new profile.
    this.usersApi
      .save(
        this.user.uid,
        {
          name: f.name,
          email: this.user.email ?? '',
          mobile: f.mobile,
          village: f.village,
          houseNumber: f.houseNumber,
          street: f.street,
          landmark: f.landmark,
        },
        !this.hasExistingProfile,
      )
      .subscribe({
        next: (success) => {
          this.saving = false;
          if (success) {
            this.hasExistingProfile = true;
            this.editing = false;
            this.note.show('Profile saved.', 'success');
          }
        },
        error: (error) => {
          console.error('[ProfileComponent] Save failed:', error);
          this.saving = false;
        },
      });
  }

  editProfile(): void {
    this.editing = true;
  }

  cancelEditProfile(): void {
    // Only allowed once there's a saved profile to fall back to — first-time
    // visitors must complete the form since there's nothing else to show.
    if (this.hasExistingProfile) this.editing = false;
  }

  logout(): void {
    console.log('[ProfileComponent] Signing out');
    this.auth.logout().subscribe({
      next: () => this.router.navigate(['/']),
      error: (error) => console.error('[ProfileComponent] Sign-out failed:', error),
    });
  }
}
