import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { AuthService } from '../../../../core/services/auth.service';
import { OrderService } from '../../../../core/services/order.service';
import { Order } from '../../../../core/models/models';

@Component({
  standalone: true,
  imports: [RouterLink, CurrencyPipe, DatePipe],
  templateUrl: './my-orders.component.html',
  styleUrls: ['../../store-shared.css'],
})
export class MyOrdersComponent implements OnInit {
  private auth = inject(AuthService);
  private ordersApi = inject(OrderService);

  loading = true;
  orders: Order[] = [];

  ngOnInit(): void {
    console.log('[MyOrdersComponent] Loading order history');
    this.auth.authState$.subscribe((user) => {
      if (!user) return;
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
