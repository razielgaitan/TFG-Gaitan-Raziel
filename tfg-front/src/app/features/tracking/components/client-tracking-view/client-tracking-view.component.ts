import { Component, OnInit, signal, inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { TrackingService } from '../../services/tracking.service';
import { TrackingResponse } from '../../models/tracking.model';

@Component({
  selector: 'app-client-tracking-view',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './client-tracking-view.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClientTrackingViewComponent implements OnInit {
  private route   = inject(ActivatedRoute);
  private service = inject(TrackingService);

  readonly isLoading    = signal(true);
  readonly hasError     = signal(false);
  readonly trackingData = signal<TrackingResponse | null>(null);

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) { this.hasError.set(true); this.isLoading.set(false); return; }

    this.service.getPublicTracking(id).subscribe({
      next: (data) => { this.trackingData.set(data); this.isLoading.set(false); },
      error: () => { this.hasError.set(true); this.isLoading.set(false); },
    });
  }

}
