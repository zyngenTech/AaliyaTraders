import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { AuthService } from '../../../../core/services/auth.service';
import { UserService } from '../../../../core/services/user.service';
import { NotificationService } from '../../../../core/services/notification.service';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './register.component.html',
  styleUrls: ['../../store-shared.css'],
})
export class RegisterComponent {
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private usersApi = inject(UserService);
  private note = inject(NotificationService);

  loading = false;
  googleLoading = false;

  get redirectTo(): string {
    return this.route.snapshot.queryParamMap.get('redirect') || '/account';
  }

  registerForm = this.fb.nonNullable.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    mobile: ['', [Validators.required, Validators.pattern(/^[6-9]\d{9}$/)]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  // Sign up (or sign in, if already registered) in one click with Google.
  registerWithGoogle(): void {
    console.log('[RegisterComponent] Attempting Google sign-in');
    this.googleLoading = true;

    this.auth.googleLogin().subscribe({
      next: ({ user, isNewUser }) => {
        console.log('[RegisterComponent] Google sign-in succeeded for', user.uid, 'isNewUser:', isNewUser);
        this.usersApi
          .save(user.uid, { name: user.displayName ?? '', email: user.email ?? '' }, isNewUser)
          .subscribe({
            next: () => {
              this.googleLoading = false;
              this.note.show(isNewUser ? 'Account created with Google!' : 'Welcome back!', 'success');
              this.router.navigateByUrl(this.redirectTo);
            },
            error: (error) => {
              console.error('[RegisterComponent] Could not save profile after Google sign-in:', error);
              this.googleLoading = false;
              this.router.navigateByUrl(this.redirectTo);
            },
          });
      },
      error: (error) => {
        console.error('[RegisterComponent] Google sign-in failed:', error?.code ?? error);
        this.googleLoading = false;
        if (error?.code !== 'auth/popup-closed-by-user') {
          this.note.show('Google sign-in failed. Please try again.', 'danger');
        }
      },
    });
  }

  register(): void {
    console.log('[RegisterComponent] Attempting customer registration');
    if (this.registerForm.invalid) {
      console.error('[RegisterComponent] Registration form is invalid');
      this.registerForm.markAllAsTouched();
      this.note.show('Fill in your name, a valid email, a 10-digit mobile number, and a password of at least 6 characters.', 'danger');
      return;
    }

    const f = this.registerForm.getRawValue();
    this.loading = true;

    this.auth.customerRegister(f.name, f.email, f.password).subscribe({
      next: (user) => {
        console.log('[RegisterComponent] Account created for', user.uid);
        // Save the initial profile straight away — this is the same
        // upsert used by the profile page, so editing it later updates
        // this exact same document rather than creating a new one.
        this.usersApi.save(user.uid, { name: f.name, email: f.email, mobile: f.mobile }, true).subscribe({
          next: (success) => {
            this.loading = false;
            if (success) {
              this.note.show('Account created!', 'success');
              this.router.navigateByUrl(this.redirectTo);
            }
          },
          error: (error) => {
            console.error('[RegisterComponent] Could not save initial profile:', error);
            this.loading = false;
          },
        });
      },
      error: (error) => {
        console.error('[RegisterComponent] Registration failed:', error?.code ?? error);
        this.loading = false;
        const message =
          error?.code === 'auth/email-already-in-use'
            ? 'That email is already registered. Try signing in instead.'
            : error?.code === 'auth/weak-password'
              ? 'Please choose a stronger password (at least 6 characters).'
              : 'Could not create your account. Please try again.';
        this.note.show(message, 'danger');
      },
    });
  }
}
