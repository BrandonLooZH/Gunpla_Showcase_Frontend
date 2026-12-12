import { Component, inject, resource, signal, computed, ViewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Validators } from '@angular/forms';
import { Router } from '@angular/router';

import { Observable, forkJoin, of, switchMap } from 'rxjs';
import { toSignal } from '@angular/core/rxjs-interop';

import { GradesService } from '../../services/grades.service';
import { SeriesService } from '../../services/series.service';
import { GunplaService } from '../../services/gunpla.service';
import { NotificationService } from '../../components/notification/Service/notification.service';
import { SharedService } from '../../services/shared.service';
import { LoginServices } from '../../components/login/service/login-services.services';

import { MetricBlock4 } from '../../components/metric-block/metric-block-4/metric-block-4';
import {
  E_MetricBlockType,
  C_MetricBlockValue_Summarized,
  C_MetricBlockDetails,
} from '../../components/metric-block/metric-block.models';
import { CarouselDesign2 } from '../../components/carousel-designs/carousel-design-2/carousel-design-2';
import { I_CarouselSlide } from '../../components/carousel-designs/carousel.models';

import { Popup } from '../../components/popup/popup';
import { C_PopUpButton } from '../../components/popup/popup.models';
import { SmartForm } from '../../components/smart-form/smart-form';
import {
  C_FormContent,
  C_FormField,
  C_Form,
  E_FormContentType,
  C_SmartFormButton,
  E_ButtonVariant,
  E_MediaType,
} from '../../components/smart-form/smart-form.models';

import { Button } from '@progress/kendo-angular-buttons';
import { KENDO_CHECKBOX, TextBoxComponent, TextBoxModule } from '@progress/kendo-angular-inputs';

@Component({
  imports: [MetricBlock4, CarouselDesign2, Button, KENDO_CHECKBOX, TextBoxModule, Popup, SmartForm],
  selector: 'app-series',
  styleUrl: './series.css',
  templateUrl: './series.html',
})
export class Series {
  private _GradesService = inject(GradesService);
  private _SeriesService = inject(SeriesService);
  private _GunplaService = inject(GunplaService);
  private _Notification = inject(NotificationService);
  private _Shared = inject(SharedService);
  private _Route = inject(ActivatedRoute);
  private _Login = inject(LoginServices);
  private _Router = inject(Router);

  ngOnInit() {
    this._Shared.LoadAllData();
    this.BuildDynamicForm();
  }

  _DynamicForm!: C_Form;
  @ViewChild('_DynamicFormPopUp') _DynamicFormPopUp!: Popup;
  @ViewChild('_DynamicFormComponent') _DynamicFormComponent!: SmartForm;
  _CurrentOpenedPopUp = signal<Popup | null>(null);
  _CurrentTargetedId: number = 0;
  get _DynamicFormButtonsList(): C_SmartFormButton[] {
    return [
      new C_SmartFormButton('Confirm', () => {
        if (this._CurrentTargetedId) {
          if (
            this._DynamicForm._Fields[this._DynamicFormComponent.activeFieldIndex()]._FieldName ===
            'Delete Series'
          ) {
            // read the name BEFORE deleting; the service removes it from the signal
            const target = this._SeriesService
              .series()
              .find((x) => x.series_id === this._CurrentTargetedId);
            const label = `${target?.series_name}|${target?.series_short_form}`;

            this._SeriesService.DeleteTargetSeries(this._CurrentTargetedId).subscribe({
              next: () => {
                this._Notification.success(`${label} deleted`, 'Congratulation', 5);
                this.ClosePopUpForm();
              },
              error: (err) => {
                this._Notification.error(err.error?.message ?? 'Failed to remove');
              },
            });
          } else {
            const data = this._DynamicFormComponent.toSubmit();
            const images = data['series_images'];
            const newFiles: File[] = images?.newFiles ?? [];
            const keptUrls: string[] | undefined = images?.existingUrls;

            const original =
              this._SeriesService.series().find((x) => x.series_id === this._CurrentTargetedId)
                ?.series_images ?? [];
            // if the form didn't report the field at all, delete nothing
            const removed = keptUrls ? original.filter((url) => !keptUrls.includes(url)) : [];

            const deletes$: Observable<unknown> = removed.length
              ? forkJoin(
                  removed.map((url) =>
                    this._SeriesService.DeleteTargetSeriesImage(this._CurrentTargetedId, url),
                  ),
                )
              : of(null);

            deletes$
              .pipe(
                switchMap(() =>
                  this._SeriesService.UpdateTargetSeries(
                    {
                      series_id: this._CurrentTargetedId,
                      series_name: data['series_name'],
                      series_short_form: data['series_shortform'],
                    },
                    newFiles,
                  ),
                ),
              )
              .subscribe({
                next: (res) => {
                  this._Notification.success(
                    `${res.data.series_name}|${res.data.series_short_form} updated`,
                    'Congratulation',
                    5,
                  );
                  this.ClosePopUpForm();
                },
                error: (err) => this._Notification.error(err.error?.message ?? 'Failed to update'),
              });
          }
        } else {
          const data = this._DynamicFormComponent.toSubmit();
          const newFiles: File[] = data['series_images']?.newFiles ?? [];

          this._SeriesService
            .RegisterSeries(
              {
                series_name: data['series_name'],
                series_short_form: data['series_shortform'],
              },
              newFiles,
            )
            .subscribe({
              next: () => {
                this._Notification.success('New series added', 'Congratulation', 5);
                this.ClosePopUpForm();
              },
              error: (err) => {
                this._Notification.error(err.error?.message ?? 'Failed to add');
              },
            });
        }
      }),
      new C_SmartFormButton('Cancel', () => this.ClosePopUpForm(), E_ButtonVariant.Danger),
    ];
  }

  BuildDynamicForm() {
    this._DynamicForm = new C_Form(1000, [
      new C_FormField(
        {
          _FieldName: 'Series Details',
          _Contents: [
            new C_FormContent('Series Name', 'series_name', '', E_FormContentType.Text, {
              _Validators: [Validators.required],
              _Lockable: true,
              _CanUnlock: true,
            }),
            new C_FormContent('Series Shortform', 'series_shortform', '', E_FormContentType.Text, {
              _Validators: [Validators.required],
              _Lockable: true,
              _CanUnlock: true,
            }),
            new C_FormContent('Series Images', 'series_images', '', E_FormContentType.PhotoVideo, {
              _MediaType: E_MediaType.Image,
              _Lockable: true,
              _CanUnlock: true,
            }),
          ],
        },
        {
          _FieldColumnsAmount: 2,
        },
      ),
      new C_FormField(
        {
          _FieldName: 'Delete Series',
          _Contents: [
            new C_FormContent(
              '',
              'delete_series_confirm_text',
              'Are You Sure You Want To Delete This Series?',
              E_FormContentType.Label,
              {},
            ),
          ],
        },
        { _TabColor: 'var(--color-error)', _ShowIf: () => !!this._CurrentTargetedId },
      ),
    ]);
  }

  OpenPopUpForm(popUp: Popup, id?: number) {
    this._CurrentOpenedPopUp()?.close();
    this._CurrentOpenedPopUp.set(popUp);
    this._CurrentOpenedPopUp()?.open();
    this._CurrentTargetedId = 0;

    this._DynamicFormComponent?.reset(); // ← optional chaining, and called after open()

    if (id) {
      const target = this._SeriesService.series().find((x) => x.series_id === id);
      if (target) {
        this._CurrentTargetedId = id;
        this._DynamicFormComponent?.patch({
          series_name: target.series_name,
          series_shortform: target.series_short_form,
          series_images: target.series_images,
        });
      }
    }
  }

  ClosePopUpForm() {
    this._DynamicFormComponent?.reset();
    this._CurrentOpenedPopUp()?.close();
    this._CurrentOpenedPopUp.set(null);
    this._CurrentTargetedId = 0;
  }

  _Series = computed<I_CarouselSlide[]>(() => {
    const counts = new Map<number, number>();
    for (const g of this._GunplaService.gunplas()) {
      counts.set(g.gunpla_series_id, (counts.get(g.gunpla_series_id) ?? 0) + 1);
    }

    return this._SeriesService
      .series()
      .map((sr) => ({ ...sr, count: counts.get(sr.series_id) ?? 0 }))
      .sort((a, b) => b.count - a.count || a.series_name.localeCompare(b.series_name))
      .map((sr) => {
        const selected = this._SeriesId() === sr.series_id;
        return {
          _Title: sr.series_name,
          _Subtitle: `#${sr.series_short_form}`,
          _Selected: selected,
          _ImagePath: sr.series_images?.[0] ?? '',
          _OnClick:
            sr.count > 0
              ? () =>
                  this._Router.navigate(['/series'], { queryParams: { series_id: sr.series_id } })
              : undefined,
          _OnEdit: this._Login.isAdmin
            ? (e) => this.OpenPopUpForm(this._DynamicFormPopUp, sr.series_id)
            : undefined,
        };
      });
  });

  private _QueryParams = toSignal(this._Route.queryParamMap, {
    initialValue: this._Route.snapshot.queryParamMap,
  });

  _SeriesId = computed(() => {
    const raw = this._QueryParams().get('series_id');
    return raw === null ? null : Number(raw);
  });

  _FilteredItems = computed<C_MetricBlockDetails[]>(() => {
    const seriesId = this._SeriesId();
    const grade = this._GradesService.grades();

    if (seriesId) {
      return this._GunplaService
        .gunplas()
        .filter((x) => x.gunpla_series_id === seriesId)
        .map(
          (fi) =>
            new C_MetricBlockDetails(
              {
                _Title:
                  grade.find((g) => g.grade_id === fi.gunpla_grade)?.grade_name ?? 'Unknown grade',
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
                grade.find((g) => g.grade_id === fi.gunpla_grade)?.grade_name ?? 'Unknown grade',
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
