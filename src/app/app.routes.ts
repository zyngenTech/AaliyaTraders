import { Routes } from '@angular/router';
import { adminGuard } from './core/guards/admin.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/customer/layout/store-layout.component').then((m) => m.StoreLayoutComponent),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/customer/pages/home/home.component').then((m) => m.HomeComponent),
      },
      {
        path: 'products',
        loadComponent: () =>
          import('./features/customer/pages/products/products.component').then((m) => m.ProductsComponent),
      },
      {
        path: 'categories',
        loadComponent: () =>
          import('./features/customer/pages/categories/categories.component').then((m) => m.CategoriesComponent),
      },
      {
        path: 'product/:id',
        loadComponent: () =>
          import('./features/customer/pages/product-detail/product-detail.component').then(
            (m) => m.ProductDetailComponent,
          ),
      },
      {
        path: 'cart',
        loadComponent: () =>
          import('./features/customer/pages/cart/cart-page.component').then((m) => m.CartPageComponent),
      },
      {
        path: 'checkout',
        loadComponent: () =>
          import('./features/customer/pages/checkout/checkout.component').then((m) => m.CheckoutComponent),
      },
      {
        path: 'order/:id',
        loadComponent: () =>
          import('./features/customer/pages/order-view/order-view.component').then(
            (m) => m.OrderViewComponent,
          ),
      },
      {
        path: 'login',
        loadComponent: () =>
          import('./features/customer/pages/login/login.component').then((m) => m.LoginComponent),
      },
      {
        path: 'register',
        loadComponent: () =>
          import('./features/customer/pages/register/register.component').then((m) => m.RegisterComponent),
      },
      {
        path: 'account',
        // No guard: signed-out visitors land here too and see a
        // "log in for these benefits" prompt instead of being redirected.
        loadComponent: () =>
          import('./features/customer/pages/account/profile.component').then((m) => m.ProfileComponent),
      },
      {
        path: 'account/orders',
        // No guard: signed-out visitors see a "no orders — log in" message
        // instead of being bounced straight to /login.
        loadComponent: () =>
          import('./features/customer/pages/account/my-orders.component').then((m) => m.MyOrdersComponent),
      },
      {
        path: 'about',
        loadComponent: () =>
          import('./features/customer/pages/about/about.component').then((m) => m.AboutComponent),
      },
      {
        path: 'contact',
        loadComponent: () =>
          import('./features/customer/pages/contact/contact.component').then((m) => m.ContactComponent),
      },
      {
        path: 'privacy',
        loadComponent: () =>
          import('./features/customer/pages/privacy/privacy.component').then((m) => m.PrivacyComponent),
      },
    ],
  },
  {
    path: 'admin/login',
    loadComponent: () => import('./features/admin/admin.component').then((m) => m.AdminComponent),
    data: { page: 'login' },
  },
  {
    path: 'admin/:page',
    canActivate: [adminGuard],
    loadComponent: () => import('./features/admin/admin.component').then((m) => m.AdminComponent),
  },
  { path: '**', redirectTo: '' },
];
