import { Pipe, PipeTransform } from '@angular/core';
import { optimizedImageUrl } from '../core/utils/image.util';

// Usage: [src]="product.imageUrl | imgSize:400"
// Requests a Cloudinary-optimized image at the given display width instead
// of the original upload. No-op for any non-Cloudinary URL.
@Pipe({ name: 'imgSize', standalone: true })
export class ImgSizePipe implements PipeTransform {
  transform(url: string | null | undefined, width: number): string {
    return optimizedImageUrl(url, width);
  }
}
