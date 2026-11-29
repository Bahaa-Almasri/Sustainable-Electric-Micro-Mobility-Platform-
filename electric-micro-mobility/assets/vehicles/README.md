The app uses transparent WebP copies of the original vehicle artwork:

| Vehicle | Detail / sign-in (640 px maximum edge) | Cards (256 px maximum edge) | Original master |
| --- | --- | --- | --- |
| Scooter | `scooter.webp` | `scooter-thumb.webp` | `electric-scooter-elite.png` |
| Bike | `bike.webp` | `bike-thumb.webp` | `ebike.png` |
| Car | `car.webp` | `car-thumb.webp` | `microlino.png` |

`lib/vehicle-image-map.ts` selects the appropriate size. Only the WebP files are referenced by the app; the PNGs remain as source artwork.

The optimized copies trim empty transparent margins, retain 24 source pixels of padding around the visible artwork, preserve alpha, and use Lanczos resizing and WebP quality 82. They render with Expo Image using centered `contain` placement and memory/disk caching. Hero images are children of their circular backgrounds, so their centers stay aligned on different screen sizes.
