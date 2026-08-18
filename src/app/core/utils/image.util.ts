// Single place that knows how to ask Cloudinary for a right-sized image
// instead of the original upload. Product/category/banner images are
// uploaded to Cloudinary by hand and only the resulting delivery URL
// (e.g. https://res.cloudinary.com/<cloud>/image/upload/v.../file.jpg) is
// saved in Firestore's `imageUrl` field — this function rewrites that URL
// to add Cloudinary's on-the-fly transformations (auto format → WebP/AVIF
// where supported, auto quality, and a specific width) so a 150px product
// card never downloads a multi-megabyte original. The stored Firestore
// value is never modified — only the URL used in the `src` attribute at
// render time.
//
// Any URL that ISN'T a Cloudinary delivery URL (e.g. one of the very few
// products whose image was instead uploaded via the admin's optional
// Firebase Storage file-picker) is returned completely unchanged — a safe
// pass-through, never a broken image.
export function optimizedImageUrl(url: string | null | undefined, width: number): string {
  if (!url) return '';
  if (!url.includes('res.cloudinary.com')) return url;

  const marker = '/upload/';
  const markerIndex = url.indexOf(marker);
  if (markerIndex === -1) return url;

  const afterMarker = url.slice(markerIndex + marker.length);
  // Someone already hand-crafted a transformation into this URL — don't
  // stack a second one on top of it.
  if (/^[a-z]+_[^/]+(,[a-z]+_[^/]+)*\//.test(afterMarker)) return url;

  const prefix = url.slice(0, markerIndex + marker.length);
  return `${prefix}f_auto,q_auto,w_${width}/${afterMarker}`;
}
