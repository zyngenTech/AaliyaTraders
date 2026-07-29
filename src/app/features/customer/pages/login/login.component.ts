import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { AuthService } from '../../../../core/services/auth.service';
import { UserService } from '../../../../core/services/user.service';
import { NotificationService } from '../../../../core/services/notification.service';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrls: ['../../store-shared.css'],
})
export class LoginComponent {
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private usersApi = inject(UserService);
  private note = inject(NotificationService);

  loading = false;
  googleLoading = false;

  // Lets other pages (like checkout) send the customer here and get them
  // back to exactly where they left off — e.g. /login?redirect=/checkout.
  get redirectTo(): string {
    return this.route.snapshot.queryParamMap.get('redirect') || '/account';
  }

  loginForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  login(): void {
    console.log('[LoginComponent] Attempting customer sign-in');
    if (this.loginForm.invalid) {
      console.error('[LoginComponent] Enter a valid email address and password');
      this.loginForm.markAllAsTouched();
      this.note.show('Enter a valid email address and password.', 'danger');
      return;
    }

    const f = this.loginForm.getRawValue();
    this.loading = true;

    // Observable-based API call — subscribe() replaces the old .then()/.catch().
    this.auth.customerLogin(f.email, f.password).subscribe({
      next: (user) => {
        console.log('[LoginComponent] Sign-in succeeded for', user.uid);
        this.loading = false;
        this.note.show('Welcome back!', 'success');
        this.router.navigateByUrl(this.redirectTo);
      },
      error: (error) => {
        // The service already logged the exact error code/message/object
        // to the console — here we just show a friendly message.
        console.error('[LoginComponent] Sign-in failed:', error?.code ?? error);
        this.loading = false;
        this.note.show('Invalid email or password.', 'danger');
      },
    });
  }

  // Sign in / sign up in one click using a Google account (popup flow).
  loginWithGoogle(): void {
    console.log('[LoginComponent] Attempting Google sign-in');
    this.googleLoading = true;

    this.auth.googleLogin().subscribe({
      next: ({ user, isNewUser }) => {
        console.log('[LoginComponent] Google sign-in succeeded for', user.uid, 'isNewUser:', isNewUser);
        // Upsert the profile with whatever Google gave us — merge:true means
        // this never overwrites details (like mobile) the customer already saved.
        this.usersApi
          .save(user.uid, { name: user.displayName ?? '', email: user.email ?? '' }, isNewUser)
          .subscribe({
            next: () => {
              this.googleLoading = false;
              this.note.show(isNewUser ? 'Account created with Google!' : 'Welcome back!', 'success');
              this.router.navigateByUrl(this.redirectTo);
            },
            error: (error) => {
              console.error('[LoginComponent] Could not save profile after Google sign-in:', error);
              this.googleLoading = false;
              this.router.navigateByUrl(this.redirectTo);
            },
          });
      },
      error: (error) => {
        console.error('[LoginComponent] Google sign-in failed:', error?.code ?? error);
        this.googleLoading = false;
        if (error?.code !== 'auth/popup-closed-by-user') {
          this.note.show('Google sign-in failed. Please try again.', 'danger');
        }
      },
    });
  }
}
