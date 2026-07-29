import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { OrderService } from '../../../../core/services/order.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { ORDER_STEPS, Order } from '../../../../core/models/models';

@Component({
  standalone: true,
  imports: [RouterLink, CurrencyPipe, DatePipe],
  templateUrl: './order-view.component.html',
  styleUrls: ['../../store-shared.css'],
})
export class OrderViewComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private ordersApi = inject(OrderService);
  private note = inject(NotificationService);

  // The five-stage journey shown as a Flipkart-style progress tracker.
  readonly steps = ORDER_STEPS;

  loading = true;
  order: Order | null = null;
  notFound = false;

  // Index of the order's current stage within `steps` (-1 for cancelled,
  // which is shown as its own banner instead of a position on the line).
  get currentStepIndex(): number {
    if (!this.order) return -1;
    return this.steps.findIndex((s) => s.status === this.order!.status);
  }

  ngOnInit(): void {
    console.log('[OrderViewComponent] Loading order view page');
    this.route.paramMap.subscribe((params) => {
      const id = params.get('id');
      if (id) this.loadOrder(id);
    });
  }

  private loadOrder(id: string): void {
    this.loading = true;
    this.notFound = false;
    this.ordersApi.get(id).subscribe({
      next: (order) => {
        this.loading = false;
        this.order = order;
        this.notFound = !order;
        if (!order) {
          console.warn('[OrderViewComponent] No order found for id', id);
        }
      },
      error: (error) => {
        console.error('[OrderViewComponent] Could not load order:', error);
        this.loading = false;
        this.notFound = true;
        this.note.show('Could not load this order. Please try again.', 'danger');
      },
    });
  }
}
