import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CategoryService } from '../../../../core/services/category.service';
import { ProductService } from '../../../../core/services/product.service';
import { Category } from '../../../../core/models/models';

@Component({
  standalone: true,
  imports: [RouterLink],
  templateUrl: './categories.component.html',
  styleUrls: ['../../store-shared.css'],
})
export class CategoriesComponent implements OnInit {
  private categoriesApi = inject(CategoryService);
  private productsApi = inject(ProductService);

  categories: Category[] = [];
  loading = true;
  // categoryId -> how many active products are in it, so each card can
  // show a real count instead of a made-up number.
  private productCounts = new Map<string, number>();

  ngOnInit(): void {
    console.log('[CategoriesComponent] Loading categories page');
    this.categoriesApi.list().subscribe({
      next: (categories) => {
        this.categories = categories;
        this.loading = false;
      },
      error: (error) => {
        console.error('[CategoriesComponent] Could not load categories:', error);
        this.loading = false;
      },
    });

    this.productsApi.list().subscribe({
      next: (products) => {
        this.productCounts.clear();
        for (const product of products) {
          this.productCounts.set(product.categoryId, (this.productCounts.get(product.categoryId) ?? 0) + 1);
        }
      },
      error: (error) => console.error('[CategoriesComponent] Could not load product counts:', error),
    });
  }

  productCount(categoryId: string): number {
    return this.productCounts.get(categoryId) ?? 0;
  }
}
