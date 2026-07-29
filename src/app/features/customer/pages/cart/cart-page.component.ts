import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CurrencyPipe } from '@angular/common';
import { CartService } from '../../../../core/services/cart.service';

@Component({
  standalone: true,
  imports: [RouterLink, CurrencyPipe],
  templateUrl: './cart-page.component.html',
  styleUrls: ['../../store-shared.css'],
})
export class CartPageComponent {
  readonly cart = inject(CartService);

  get delivery(): number {
    return this.cart.subtotal > 0 ? 30 : 0;
  }

  get total(): number {
    return this.cart.subtotal + this.delivery;
  }
}
