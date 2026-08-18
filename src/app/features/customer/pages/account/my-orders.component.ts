import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { AuthService } from '../../../../core/services/auth.service';
import { OrderService } from '../../../../core/services/order.service';
import { ImgSizePipe } from '../../../../shared/img-size.pipe';
import { Order } from '../../../../core/models/models';

@Component({
  standalone: true,
  imports: [RouterLink, CurrencyPipe, DatePipe, ImgSizePipe],
  templateUrl: './my-orders.component.html',
  styleUrls: ['../../store-shared.css'],
})
export class MyOrdersComponent implements OnInit {
  private auth = inject(AuthService);
  private ordersApi = inject(OrderService);

  loading = true;
  orders: Order[] = [];
  // No route guard here — a signed-out visitor still lands on this page,
  // just sees a "no orders — log in" message instead of their history.
  signedIn = true;

  ngOnInit(): void {
    console.log('[MyOrdersComponent] Loading order history');
    this.auth.authState$.subscribe((user) => {
      this.signedIn = !!user;
      if (!user) {
        this.loading = false;
        return;
      }
      this.ordersApi.myOrders(user.uid).subscribe({
        next: (orders) => {
          this.orders = orders;
          this.loading = false;
        },
        error: (error) => {
          console.error('[MyOrdersComponent] Could not load orders:', error);
          this.loading = false;
        },
      });
    });
  }
}
