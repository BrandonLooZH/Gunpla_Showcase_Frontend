import { Component, inject, resource, signal, computed } from '@angular/core';
import { GradesService } from '../../services/grades.service';
import { SeriesService } from '../../services/series.service';
import { GunplaService } from '../../services/gunpla.service';
import { NotificationService } from '../../components/notification/Service/notification.service';
import { SharedService } from '../../services/shared.service';
import { CarouselDesign3 } from '../../components/carousel-designs/carousel-design-3/carousel-design-3';
import { I_CarouselSlide } from '../../components/carousel-designs/carousel.models';

@Component({
  imports: [CarouselDesign3],
  selector: 'app-dashboard',
  styleUrl: './dashboard.css',
  templateUrl: './dashboard.html',
})
export class Dashboard {
  private _GradesService = inject(GradesService);
  private _SeriesService = inject(SeriesService);
  private _GunplaService = inject(GunplaService);
  private _Notification = inject(NotificationService);
  private _Shared = inject(SharedService);

  ngOnInit() {
    this._Shared.LoadAllData();
  }

  _FavoriteGunplas = computed<I_CarouselSlide[]>(() =>
    this._GunplaService
      .gunplas()
      .filter((x) => x.is_favorite)
      .map((g) => ({
        _Title: g.gunpla_name,
        _Subtitle:
          this._GradesService.grades().find((gr) => gr.grade_id === g.gunpla_grade)?.grade_name ??
          'Grade Undefined',
        _Description: `From ${this._SeriesService.series().find((sr) => sr.series_id === g.gunpla_series_id)?.series_name ?? 'an unknown series'}`,
        _ToNextInterval: 5,
        _ImagePath: g.gunpla_images?.[0] ?? '',
      })),
  );
}
