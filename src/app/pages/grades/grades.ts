import { Component, inject, resource, signal, computed, ViewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Validators } from '@angular/forms';
import { Router } from '@angular/router';

import { Observable, of, switchMap } from 'rxjs';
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
            'Delete Grade'
          ) {
            const name = this._GradesService
              .grades()
              .find((x) => x.grade_id === this._CurrentTargetedId)?.grade_name;

            this._GradesService.DeleteTargetGrade(this._CurrentTargetedId).subscribe({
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
            const images = data['grade_image'];
            const newFile: File | null = images?.newFiles?.[0] ?? null;
            const keptUrls: string[] = images?.existingUrls ?? [];

            const originalImage =
              this._GradesService.grades().find((x) => x.grade_id === this._CurrentTargetedId)
                ?.grade_image ?? null;

            // cleared = it had an image, the form no longer keeps it, and no replacement was chosen.
            // (A replacement upload already replaces and deletes the old one on the backend.)
            const cleared = !!originalImage && !keptUrls.includes(originalImage) && !newFile;

            const clear$: Observable<unknown> = cleared
              ? this._GradesService.DeleteTargetGradeImage(this._CurrentTargetedId)
              : of(null);

            clear$
              .pipe(
                switchMap(() =>
                  this._GradesService.UpdateTargetGrade(
                    { grade_id: this._CurrentTargetedId, grade_name: data['grade_name'] },
                    newFile,
                  ),
                ),
              )
              .subscribe({
                next: (res) => {
                  this._Notification.success(`${res.data.grade_name} updated`, 'Congratulation', 5);
                  this.ClosePopUpForm();
                },
                error: (err) => this._Notification.error(err.error?.message ?? 'Failed to update'),
              });
          }
        } else {
          const data = this._DynamicFormComponent.toSubmit();
          const newFile: File | null = data['grade_image']?.newFiles?.[0] ?? null;

          this._GradesService.RegisterGrade({ grade_name: data['grade_name'] }, newFile).subscribe({
            next: () => {
              this._Notification.success('New grade Added', 'Congratulation', 5);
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
          _FieldName: 'Grade Details',
          _Contents: [
            new C_FormContent('Grade Name', 'grade_name', '', E_FormContentType.Text, {
              _Validators: [Validators.required],
              _Lockable: true,
              _CanUnlock: true,
            }),
            new C_FormContent('Grade Image', 'grade_image', '', E_FormContentType.PhotoVideo, {
              _MaxPhotos: 1,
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
          _FieldName: 'Delete Grade',
          _Contents: [
            new C_FormContent(
              '',
              'delete_grade_confirm_text',
              'Are You Sure You Want To Delete This Grade?',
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
      const target = this._GradesService.grades().find((x) => x.grade_id === id);
      if (target) {
        this._CurrentTargetedId = id;
        this._DynamicFormComponent?.patch({
          grade_name: target.grade_name,
          grade_image: target.grade_image,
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
        const selected = this._GradeId() === gr.grade_id;
        return {
          _Title: gr.grade_name,
          _ImagePath: gr.grade_image,
          _Selected: selected,
          _OnClick:
            gr.count > 0
              ? () => this._Router.navigate(['/grades'], { queryParams: { grade_id: gr.grade_id } })
              : undefined,
          _OnEdit: this._Login.isAdmin
            ? (e) => this.OpenPopUpForm(this._DynamicFormPopUp, gr.grade_id)
            : undefined,
        };
      });
  });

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
