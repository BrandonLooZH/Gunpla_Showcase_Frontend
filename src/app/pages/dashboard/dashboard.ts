import { Component, inject, resource, signal, computed } from '@angular/core';
import { Router } from '@angular/router';
import { GradesService } from '../../services/grades.service';
import { SeriesService } from '../../services/series.service';
import { GunplaService } from '../../services/gunpla.service';
import { LoginServices } from '../../components/login/service/login-services.services';

import { NotificationService } from '../../components/notification/Service/notification.service';
import { SharedService } from '../../services/shared.service';

// import { CarouselDesign5 } from '../../components/carousel-designs/carousel-design-5/carousel-design-5';
// import { CarouselDesign6 } from '../../components/carousel-designs/carousel-design-6/carousel-design-6';
// import { I_CarouselSlide } from '../../components/carousel-designs/carousel.models';
// import { I_FeatureSlide } from '../../components/carousel-designs/carousel-design-6/carousel-design-6';

import { TearRevealDesign1 } from '../../components/tear-reveal/tear-reveal-design-1/tear-reveal-design-1';

@Component({
  // imports: [TearRevealDesign1, CarouselDesign5, CarouselDesign6],
  imports: [TearRevealDesign1],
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
  private _Login = inject(LoginServices);
  private _Router = inject(Router);

  ngOnInit() {
    this._Shared.LoadAllData();
  }

  // _FavoriteGunplas = computed<I_FeatureSlide[]>(() =>
  //   this._GunplaService
  //     .gunplas()
  //     .filter((x) => x.is_favorite)
  //     .map((g) => ({
  //       _Title: g.gunpla_name,
  //       // _Subtitle:
  //       //   this._GradesService.grades().find((gr) => gr.grade_id === g.gunpla_grade)?.grade_name ??
  //       //   'Grade Undefined',
  //       // _Description: `From ${this._SeriesService.series().find((sr) => sr.series_id === g.gunpla_series_id)?.series_name ?? 'an unknown series'}`,
  //       _ToNextInterval: 5,
  //       _ImagePath: g.gunpla_images?.[0] ?? '',
  //       _Labels: [
  //         this._GradesService.grades().find((gr) => gr.grade_id === g.gunpla_grade)?.grade_name ??
  //           'Grade Undefined',
  //         this._SeriesService.series().find((sr) => sr.series_id === g.gunpla_series_id)
  //           ?.series_name ?? 'an unknown series',
  //       ],
  //     })),
  // );

  // _Grades = computed<I_CarouselSlide[]>(() => {
  //   const counts = new Map<number, number>();
  //   for (const g of this._GunplaService.gunplas()) {
  //     counts.set(g.gunpla_grade, (counts.get(g.gunpla_grade) ?? 0) + 1);
  //   }

  //   return this._GradesService
  //     .grades()
  //     .map((gr) => ({ ...gr, count: counts.get(gr.grade_id) ?? 0 }))
  //     .sort((a, b) => b.count - a.count || a.grade_name.localeCompare(b.grade_name))
  //     .map((gr) => ({
  //       _Title: gr.grade_name,
  //       _ImagePath: gr.grade_image,
  //       _OnClick:
  //         gr.count > 0
  //           ? () => {
  //               switch (this._Login.isAdmin) {
  //                 case true:
  //                   this._Router.navigate(['/grades'], { queryParams: { grade_id: gr.grade_id } });
  //                   break;
  //                 case false:
  //                   this._GunplaService.gradeId.set(gr.grade_id);
  //                   this._GunplaService.seriesId.set(null);
  //                   this._Router.navigate(['/gunpla']);
  //                   break;
  //               }
  //             }
  //           : undefined,
  //     }));
  // });

  // _Series = computed<I_CarouselSlide[]>(() => {
  //   const counts = new Map<number, number>();
  //   for (const g of this._GunplaService.gunplas()) {
  //     counts.set(g.gunpla_series_id, (counts.get(g.gunpla_series_id) ?? 0) + 1);
  //   }

  //   return this._SeriesService
  //     .series()
  //     .map((sr) => ({ ...sr, count: counts.get(sr.series_id) ?? 0 }))
  //     .sort((a, b) => b.count - a.count || a.series_name.localeCompare(b.series_name))
  //     .map((sr) => ({
  //       _Title: sr.series_name,
  //       _Subtitle: `#${sr.series_short_form}`,
  //       _ImagePath: sr.series_images?.[0] ?? '',
  //       _OnClick:
  //         sr.count > 0
  //           ? () => {
  //               switch (this._Login.isAdmin) {
  //                 case true:
  //                   this._Router.navigate(['/series'], {
  //                     queryParams: { series_id: sr.series_id },
  //                   });
  //                   break;
  //                 case false:
  //                   this._GunplaService.seriesId.set(sr.series_id);
  //                   this._GunplaService.gradeId.set(null);
  //                   this._Router.navigate(['/gunpla']);
  //                   break;
  //               }
  //             }
  //           : undefined,
  //     }));
  // });
}
