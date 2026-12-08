import { Component, inject, resource, signal, computed } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';
import { toSignal } from '@angular/core/rxjs-interop';
import { GradesService } from '../../services/grades.service';
import { SeriesService } from '../../services/series.service';
import { GunplaService } from '../../services/gunpla.service';
import { NotificationService } from '../../components/notification/Service/notification.service';
import { SharedService } from '../../services/shared.service';
import { MetricBlock4 } from '../../components/metric-block/metric-block-4/metric-block-4';
import {
  E_MetricBlockType,
  C_MetricBlockValue_Summarized,
  C_MetricBlockDetails,
} from '../../components/metric-block/metric-block.models';
import { CarouselDesign2 } from '../../components/carousel-designs/carousel-design-2/carousel-design-2';

@Component({
  imports: [MetricBlock4, CarouselDesign2],
  selector: 'app-grades',
  styleUrl: './grades.css',
  templateUrl: './grades.html',
})
export class Grades {
  private _GradesService = inject(GradesService);
  private _SeriesService = inject(SeriesService);
  private _GunplaService = inject(GunplaService);
  private _Notification = inject(NotificationService);
  private _Shared = inject(SharedService);
  private _Route = inject(ActivatedRoute);

  ngOnInit() {
    this._Shared.LoadAllData();
  }

  private _QueryParams = toSignal(this._Route.queryParamMap, {
    initialValue: this._Route.snapshot.queryParamMap,
  });

  _GradeId = computed(() => {
    const raw = this._QueryParams().get('grade_id');
    return raw === null ? null : Number(raw);
  });

  _FilteredItems = computed<C_MetricBlockDetails[]>(() => {
    const gradeId = this._GradeId();
    const series = this._SeriesService.series();

    if (gradeId) {
      return this._GunplaService
        .gunplas()
        .filter((x) => x.gunpla_grade === gradeId)
        .map(
          (fi) =>
            new C_MetricBlockDetails(
              {
                _Title:
                  series.find((s) => s.series_id === fi.gunpla_series_id)?.series_name ??
                  'Unknown series',
                _Value: new C_MetricBlockValue_Summarized(fi.gunpla_name),
                _MetricBlockType: E_MetricBlockType.summarizedMetricBlock,
              },
              {
                _ShowPhoto: !!fi.gunpla_images?.length,
                _Photo: fi.gunpla_images?.[0],
                _ColSpan: 2,
                _RowSpan: 1,
              },
            ),
        );
    } else {
      return this._GunplaService.gunplas().map(
        (fi) =>
          new C_MetricBlockDetails(
            {
              _Title:
                series.find((s) => s.series_id === fi.gunpla_series_id)?.series_name ??
                'Unknown series',
              _Value: new C_MetricBlockValue_Summarized(fi.gunpla_name),
              _MetricBlockType: E_MetricBlockType.summarizedMetricBlock,
            },
            {
              _ShowPhoto: !!fi.gunpla_images?.length,
              _Photo: fi.gunpla_images?.[0],
              _ColSpan: 2,
              _RowSpan: 1,
            },
          ),
      );
    }
  });
}
