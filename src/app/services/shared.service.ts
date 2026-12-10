import { Service, inject } from '@angular/core';
import { GradesService } from './grades.service';
import { SeriesService } from './series.service';
import { GunplaService } from './gunpla.service';
import { NotificationService } from '../components/notification/Service/notification.service';

@Service()
export class SharedService {
  private _GradesService = inject(GradesService);
  private _SeriesService = inject(SeriesService);
  private _GunplaService = inject(GunplaService);
  private _Notification = inject(NotificationService);

  // each service fills its own signal via tap(), so only errors are handled here
  LoadAllData() {
    this._GradesService.GetAllGrades().subscribe({
      error: (err) => this._Notification.error(err.error?.message ?? 'Failed to load grades'),
    });
    this._SeriesService.GetAllSeries().subscribe({
      error: (err) => this._Notification.error(err.error?.message ?? 'Failed to load series'),
    });
    this._GunplaService.GetAllGunpla().subscribe({
      error: (err) => this._Notification.error(err.error?.message ?? 'Failed to load gunpla'),
    });
  }
}
