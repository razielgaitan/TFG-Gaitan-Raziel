import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { PhotoEntry, QuoteFoto } from '../../models/quote.model';
import { QuotesService } from '../../services/quotes.service';

@Component({
  selector: 'app-quote-photos',
  standalone: true,
  imports: [MatProgressSpinnerModule],
  templateUrl: './quote-photos.component.html',
  styleUrl: './quote-photos.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuotePhotosComponent implements OnInit {
  quoteId = input<string | null>(null);
  initialFotos = input<QuoteFoto[]>([]);

  private quotesSvc = inject(QuotesService);
  private destroyRef = inject(DestroyRef);

  protected open = signal(true);
  readonly photos = signal<PhotoEntry[]>([]);
  readonly photosCount = computed(() => this.photos().filter(p => !p.uploading && !p.error).length);

  ngOnInit() {
    const fotos = this.initialFotos();
    if (fotos.length) this.setPhotos(fotos);
  }

  toggleOpen() { this.open.update(v => !v); }

  setPhotos(fotos: QuoteFoto[]) {
    this.photos.set(fotos.map(f => ({
      tempKey: null,
      previewUrl: f.signedUrl,
      uploading: false,
      deleting: false,
      error: false,
      existingId: f.id,
    })));
  }

  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []).filter(f =>
      ['image/jpeg', 'image/png'].includes(f.type) && f.size <= 10 * 1024 * 1024
    );
    if (!files.length) { input.value = ''; return; }

    const startIndex = this.photos().length;
    this.photos.update(list => [
      ...list,
      ...files.map(f => ({ tempKey: null, previewUrl: URL.createObjectURL(f), uploading: true, deleting: false, error: false })),
    ]);

    files.forEach((file, i) => {
      const idx = startIndex + i;
      this.quotesSvc.uploadFotoTemp(file).pipe(
        takeUntilDestroyed(this.destroyRef)
      ).subscribe({
        next: ({ tempKey }) => {
          this.photos.update(list => list.map((p, j) =>
            j === idx ? { ...p, tempKey, uploading: false } : p
          ));
        },
        error: () => {
          this.photos.update(list => list.map((p, j) =>
            j === idx ? { ...p, uploading: false, error: true } : p
          ));
        },
      });
    });

    input.value = '';
  }

  removePhoto(index: number): void {
    const photo = this.photos()[index];
    if (!photo || photo.deleting) return;

    if (photo.existingId) {
      const id = this.quoteId();
      if (!id) return;
      this.photos.update(list => list.map((p, i) => i === index ? { ...p, deleting: true } : p));
      this.quotesSvc.deleteFoto(id, photo.existingId).pipe(
        takeUntilDestroyed(this.destroyRef)
      ).subscribe({
        next: () => this.photos.update(list => list.filter((_, i) => i !== index)),
        error: () => this.photos.update(list => list.map((p, i) => i === index ? { ...p, deleting: false } : p)),
      });
      return;
    }

    this.photos.update(list => {
      const next = [...list];
      const removed = next.splice(index, 1)[0];
      if (removed?.previewUrl.startsWith('blob:')) URL.revokeObjectURL(removed.previewUrl);
      return next;
    });
  }
}
