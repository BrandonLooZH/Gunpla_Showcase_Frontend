import { Component, inject, signal, computed, ViewChild, effect } from '@angular/core';
import { Validators } from '@angular/forms';

import { Observable, forkJoin, of, switchMap } from 'rxjs';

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
import { CarouselDesign3 } from '../../components/carousel-designs/carousel-design-3/carousel-design-3';
import { I_CarouselSlide } from '../../components/carousel-designs/carousel.models';

import { Popup } from '../../components/popup/popup';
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
import { KENDO_CHECKBOX, TextBoxModule } from '@progress/kendo-angular-inputs';

@Component({
  imports: [
    MetricBlock4,
    CarouselDesign2,
    CarouselDesign3,
    Button,
    KENDO_CHECKBOX,
    TextBoxModule,
    Popup,
    SmartForm,
  ],
  selector: 'app-gunpla',
  styleUrl: './gunpla.css',
  templateUrl: './gunpla.html',
})
export class Gunpla {
  private _GradesService = inject(GradesService);
  private _SeriesService = inject(SeriesService);
  private _GunplaService = inject(GunplaService);
  private _Notification = inject(NotificationService);
  private _Shared = inject(SharedService);
  private _Login = inject(LoginServices);

  ngOnInit() {
    this._Shared.LoadAllData();
  }

  constructor() {
    // runs once immediately, then again whenever grades or series change
    effect(() => {
      this._GradesService.grades();
      this._SeriesService.series();
      this.BuildDynamicForm();
    });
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
            'Delete Gunpla'
          ) {
            // read the name BEFORE deleting; the service removes it from the signal
            const name = this._GunplaService
              .gunplas()
              .find((x) => x.gunpla_id === this._CurrentTargetedId)?.gunpla_name;

            this._GunplaService.DeleteTargetGunpla(this._CurrentTargetedId).subscribe({
              next: () => {
                this._Notification.success(`${name} deleted`, 'Congratulation', 5);
                this.ClosePopUpForm();
              },
              error: (err) => {
                this._Notification.error(err.error?.message ?? 'Failed to remove');
              },
            });
          } else {
            const data = this._DynamicFormComponent.toSubmit();
            const { newFiles = [], existingUrls = [] } = data['gunpla_images'] ?? {};

            const original =
              this._GunplaService.gunplas().find((x) => x.gunpla_id === this._CurrentTargetedId)
                ?.gunpla_images ?? [];
            const removed = original.filter((url) => !existingUrls.includes(url));

            const deletes$: Observable<unknown> = removed.length
              ? forkJoin(
                  removed.map((url) =>
                    this._GunplaService.DeleteTargetGunplaImages(this._CurrentTargetedId, url),
                  ),
                )
              : of(null);

            deletes$
              .pipe(
                switchMap(() =>
                  this._GunplaService.UpdateTargetGunpla(
                    {
                      gunpla_id: this._CurrentTargetedId,
                      gunpla_name: data['gunpla_name'],
                      gunpla_grade: data['grade_id'],
                      gunpla_series_id: data['series_id'],
                      is_favorite: data['is_favorite'],
                    },
                    newFiles,
                  ),
                ),
              )
              .subscribe({
                next: (res) => {
                  this._Notification.success(
                    `${res.data.gunpla_name} updated`,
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
          const { newFiles = [] } = data['gunpla_images'] ?? {};

          this._GunplaService
            .RegisterGunpla(
              {
                gunpla_name: data['gunpla_name'],
                gunpla_grade: data['grade_id'],
                gunpla_series_id: data['series_id'],
                is_favorite: data['is_favorite'],
              },
              newFiles,
            )
            .subscribe({
              next: () => {
                this._Notification.success('New gunpla added', 'Congratulation', 5);
                this.ClosePopUpForm();
              },
              error: (err) => {
                this._Notification.error(err.error?.message ?? 'Failed to add');
              },
            });
        }
      }),
      new C_SmartFormButton(
        'Cancel',
        () => {
          this.ClosePopUpForm();
        },
        E_ButtonVariant.Danger,
      ),
    ];
  }

  BuildDynamicForm() {
    this._DynamicForm = new C_Form(1000, [
      new C_FormField(
        {
          _FieldName: 'Gunpla Details',
          _Contents: [
            new C_FormContent('Gunpla Name', 'gunpla_name', '', E_FormContentType.Text, {
              _Validators: [Validators.required],
            }),
            new C_FormContent('Grade', 'grade_id', null, E_FormContentType.Dropdown, {
              _Validators: [Validators.required],
              _Options: this._GradesService
                .grades()
                .map((g) => ({ text: g.grade_name, value: g.grade_id })),
            }),
            new C_FormContent('Series', 'series_id', null, E_FormContentType.Dropdown, {
              _Validators: [Validators.required],
              _Options: this._SeriesService
                .series()
                .map((s) => ({ text: s.series_name, value: s.series_id })),
            }),
            new C_FormContent('Favorite', 'is_favorite', false, E_FormContentType.Checkbox, {}),
            new C_FormContent('Gunpla Images', 'gunpla_images', '', E_FormContentType.PhotoVideo, {
              _MaxPhotos: 5,
              _MediaType: E_MediaType.Image,
            }),
          ],
        },
        { _FieldColumnsAmount: 2 },
      ),
      new C_FormField(
        {
          _FieldName: 'Delete Gunpla',
          _Contents: [
            new C_FormContent(
              '',
              'delete_gunpla_confirm_text',
              'Are You Sure You Want To Delete This Gunpla?',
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

    this._DynamicFormComponent?.reset();

    if (id) {
      const target = this._GunplaService.gunplas().find((x) => x.gunpla_id === id);
      if (target) {
        this._CurrentTargetedId = id;
        this._DynamicFormComponent?.patch({
          gunpla_name: target.gunpla_name,
          grade_id: target.gunpla_grade,
          series_id: target.gunpla_series_id,
          is_favorite: target.is_favorite,
          gunpla_images: target.gunpla_images,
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

  _Grades = computed<I_CarouselSlide[]>(() => {
    const counts = new Map<number, number>();
    for (const g of this._GunplaService.gunplas()) {
      counts.set(g.gunpla_grade, (counts.get(g.gunpla_grade) ?? 0) + 1);
    }

    return this._GradesService
      .grades()
      .map((gr) => ({ ...gr, count: counts.get(gr.grade_id) ?? 0 }))
      .sort((a, b) => b.count - a.count || a.grade_name.localeCompare(b.grade_name))
      .map((gr) => {
        const selected = this._GunplaService.gradeId() === gr.grade_id;
        return {
          _Title: gr.grade_name,
          _ImagePath: gr.grade_image,
          _Selected: selected,
          _OnClick:
            gr.count > 0
              ? () => this._GunplaService.gradeId.set(selected ? null : gr.grade_id)
              : undefined,
        };
      });
  });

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
        const selected = this._GunplaService.seriesId() === sr.series_id;
        return {
          _Title: sr.series_name,
          _Subtitle: `#${sr.series_short_form}`,
          _ImagePath: sr.series_images?.[0] ?? '',
          _Selected: selected,
          _OnClick:
            sr.count > 0
              ? () => this._GunplaService.seriesId.set(selected ? null : sr.series_id)
              : undefined,
        };
      });
  });

  _FilteredItems = computed<C_MetricBlockDetails[]>(() => {
    const gradeId = this._GunplaService.gradeId();
    const series = this._GunplaService.seriesId();

    return this._GunplaService
      .gunplas()
      .filter(
        (x) =>
          (gradeId === null || x.gunpla_grade === gradeId) &&
          (series === null || x.gunpla_series_id === series),
      )
      .map(
        (gunpla) =>
          new C_MetricBlockDetails(
            {
              _Title: '',
              _Value: new C_MetricBlockValue_Summarized(gunpla.gunpla_name),
              _MetricBlockType: E_MetricBlockType.summarizedMetricBlock,
            },
            {
              _ShowPhoto: !!gunpla.gunpla_images?.length,
              _Photo: gunpla.gunpla_images?.[0],
              _ColSpan: 2,
              _RowSpan: 1,
              _OnClick:
                  (gunpla.gunpla_images?.length ?? 0) >= 2
                  ? () => this.OpenDetail(gunpla.gunpla_id)
                  : undefined,
              _OnEdit: this._Login.isAdmin
                ? () => this.OpenPopUpForm(this._DynamicFormPopUp, gunpla.gunpla_id)
                : undefined,
            },
          ),
      );
  });

  @ViewChild('_DetailPopUp') _DetailPopUp!: Popup;
  _SelectedId = signal<number | null>(null);

  _SelectedGunpla = computed(() =>
    this._GunplaService.gunplas().find((x) => x.gunpla_id === this._SelectedId()),
  );

  _DetailSlides = computed<I_CarouselSlide[]>(() => {
    const gunpla = this._SelectedGunpla();
    if (!gunpla) return [];

    const grade = this._GradesService.grades().find((g) => g.grade_id === gunpla.gunpla_grade);
    const series = this._SeriesService
      .series()
      .find((s) => s.series_id === gunpla.gunpla_series_id);
    const images = gunpla.gunpla_images?.length ? gunpla.gunpla_images : [''];

    return images.slice(1).map((url) => ({
      _Title: gunpla.gunpla_name,
      _Subtitle: [grade?.grade_name, series?.series_name].filter(Boolean).join(' · '),
      _ImagePath: url,
      _ToNextInterval: 5,
    }));
  });

  OpenDetail(id: number) {
    this._SelectedId.set(id);
    this._DetailPopUp.open();
  }
}
