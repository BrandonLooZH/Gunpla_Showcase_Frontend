import {
  Component,
  input,
  signal,
  effect,
  inject,
  ViewChild,
  ElementRef,
  AfterViewInit,
  OnDestroy,
  NgZone,
  Output,
  EventEmitter,
} from '@angular/core';
import { KENDO_INPUTS } from '@progress/kendo-angular-inputs';
import { KENDO_DROPDOWNS } from '@progress/kendo-angular-dropdowns';
import { KENDO_DATEINPUTS } from '@progress/kendo-angular-dateinputs';
import { KENDO_DIALOG } from '@progress/kendo-angular-dialog';
import { KENDO_CHECKBOX } from '@progress/kendo-angular-inputs';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import {
  C_FormContent,
  C_Form,
  E_FormContentType,
  C_SmartFormButton,
  I_PhotoItem,
  C_FormField,
  I_CropRect,
  I_PhotoSelectionEvent,
  E_MediaType,
} from './smart-form.models';
import { ButtonsModule } from '@progress/kendo-angular-buttons';
import { NgTemplateOutlet } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

@Component({
  selector: 'app-smart-form',
  imports: [
    ReactiveFormsModule,
    KENDO_INPUTS,
    KENDO_DROPDOWNS,
    KENDO_DATEINPUTS,
    KENDO_DIALOG,
    KENDO_CHECKBOX,
    ButtonsModule,
    NgTemplateOutlet,
  ],
  templateUrl: './smart-form.html',
  styleUrl: './smart-form.css',
})
export class SmartForm implements AfterViewInit, OnDestroy {
  // ===== Public API (inputs/outputs) =====
  _FormFields = input.required<C_Form>(); // schema describing the fields/tabs to render
  _ShowDefaultButtons = input<boolean>(true);
  _ButtonsList = input<C_SmartFormButton[]>([]); // action buttons rendered in the dialog footer
  _TabMode = input<boolean>(false); // renders fields as a tabbed layout instead of stacked sections
  @Output() _PhotoSelectionChange = new EventEmitter<I_PhotoSelectionEvent>();

  // ===== Reactive form state =====
  private fb = inject(FormBuilder);
  _Form: FormGroup;
  ContentType = E_FormContentType; // exposed so the template can compare against the enum

  // ===== Field lock state (per-control disable/enable) =====
  lockedFields = signal<Set<string>>(new Set());

  // ===== Tab navigation state =====
  activeFieldIndex = signal(0);
  @ViewChild('tabsScrollContainer') tabsScrollContainer?: ElementRef<HTMLDivElement>;
  canScrollLeft = signal(false);
  canScrollRight = signal(false);

  // ===== Resize handling (tab arrows + crop boxes follow the form's width) =====
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private zone = inject(NgZone);
  private resizeObserver?: ResizeObserver;

  // ===== Photo/video upload + selection state =====
  selectedPhotoIds = signal<Record<string, string>>({}); // control name -> currently-previewed photo id
  private contentByControlName = new Map<string, C_FormContent>();
  private previewImageEls = new Map<string, HTMLImageElement>();
  private sanitizer = inject(DomSanitizer);

  // ===== Crop-box state (for photo fields with _AllowCrop) =====
  _CropBoxState = signal<Record<string, { left: number; top: number; size: number }>>({});
  private dragMode: 'move' | 'resize' | null = null;
  private dragContentKey = '';
  private dragStartX = 0;
  private dragStartY = 0;
  private dragStartLeft = 0;
  private dragStartTop = 0;
  private dragStartSize = 0;
  private boundMove = (e: PointerEvent) => this.onCropPointerMove(e);
  private boundUp = () => this.onCropPointerUp();

  // ===== Lifecycle =====
  constructor() {
    this._Form = this.fb.group({});

    // Rebuilds the FormGroup whenever a new schema is passed in via _FormFields.
    effect(() => {
      const formFields = this._FormFields();
      if (formFields) {
        this._Form = this.buildForm(formFields);
        setTimeout(() => this.updateScrollState());
      }
    });
  }

  ngAfterViewInit(): void {
    // Initial check once tabs are rendered
    setTimeout(() => this.updateScrollState());

    // Re-check the tab arrows and re-fit crop boxes whenever the form's width changes
    this.resizeObserver = new ResizeObserver(() =>
      this.zone.run(() => {
        this.updateScrollState();
        this.refitCropBoxes();
      }),
    );
    this.resizeObserver.observe(this.host.nativeElement);
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
    window.removeEventListener('pointermove', this.boundMove);
    window.removeEventListener('pointerup', this.boundUp);
  }

  // ===== Form building =====
  private buildForm(formFields: C_Form): FormGroup {
    const group: Record<string, FormControl> = {};
    const initiallyLocked = new Set<string>();
    this.contentByControlName.clear();

    for (const field of formFields._Fields) {
      for (const content of field._Contents) {
        this.contentByControlName.set(content._FormControlName, content);
        if (content._FormFieldTemplate) continue; // custom template fields don't get a FormControl

        const shouldLock = !!(content._Lockable && content._DefaultLocked);
        if (shouldLock) initiallyLocked.add(content._FormControlName);

        if (content._FormFieldType === E_FormContentType.PhotoVideo) {
          group[content._FormControlName] = new FormControl<I_PhotoItem[]>(
            { value: this.toPhotoItems(content._FormFieldValue), disabled: shouldLock },
            { validators: content._Validators ?? [] },
          );
          continue;
        }

        group[content._FormControlName] = new FormControl(
          { value: content._FormFieldValue ?? null, disabled: shouldLock },
          {
            validators: content._Validators ?? [],
            asyncValidators: content._AsyncValidators ?? [],
          },
        );
      }
    }

    this.lockedFields.set(initiallyLocked);
    return this.fb.group(group);
  }

  // ===== Photo selection & preview =====
  selectPhoto(content: C_FormContent, photo: I_PhotoItem): void {
    this.selectedPhotoIds.update((map) => ({ ...map, [content._FormControlName]: photo._Id }));
    this._PhotoSelectionChange.emit({ content, photo });
    if (content._AllowCrop) {
      queueMicrotask(() => this.resetCropBox(content));
    }
  }

  // Accepts a single URL string, string[], or I_PhotoItem[] and always returns I_PhotoItem[]
  private toPhotoItems(value: unknown): I_PhotoItem[] {
    if (!value) return [];
    const list = Array.isArray(value) ? value : [value];

    return list
      .filter((item) => !!item)
      .map((item) =>
        typeof item === 'string'
          ? ({
              _Id: crypto.randomUUID(),
              _Url: item,
              _IsExisting: true,
              _MediaType: this.inferMediaType(item),
            } as I_PhotoItem)
          : (item as I_PhotoItem),
      );
  }

  onPreviewImageLoad(content: C_FormContent, event: Event): void {
    this.previewImageEls.set(content._FormControlName, event.target as HTMLImageElement);
    if (content._AllowCrop) this.resetCropBox(content);
  }

  // ===== Crop-box interaction (drag to move/resize the selection square) =====
  getCropBox(content: C_FormContent): { left: number; top: number; size: number } {
    return this._CropBoxState()[content._FormControlName] ?? { left: 0, top: 0, size: 0 };
  }

  startCropMove(content: C_FormContent, event: PointerEvent): void {
    this.startCropDrag(content, event, 'move');
  }

  startCropResize(content: C_FormContent, event: PointerEvent): void {
    this.startCropDrag(content, event, 'resize');
  }

  private startCropDrag(
    content: C_FormContent,
    event: PointerEvent,
    mode: 'move' | 'resize',
  ): void {
    event.preventDefault();
    event.stopPropagation();
    const box = this.getCropBox(content);
    this.dragMode = mode;
    this.dragContentKey = content._FormControlName;
    this.dragStartX = event.clientX;
    this.dragStartY = event.clientY;
    this.dragStartLeft = box.left;
    this.dragStartTop = box.top;
    this.dragStartSize = box.size;
    window.addEventListener('pointermove', this.boundMove);
    window.addEventListener('pointerup', this.boundUp);
  }

  private onCropPointerMove(event: PointerEvent): void {
    if (!this.dragMode) return;
    const img = this.previewImageEls.get(this.dragContentKey);
    if (!img) return;
    const maxW = img.clientWidth;
    const maxH = img.clientHeight;
    const dx = event.clientX - this.dragStartX;
    const dy = event.clientY - this.dragStartY;

    let next: { left: number; top: number; size: number };
    if (this.dragMode === 'move') {
      // Move: keep the box's size fixed, clamp position so it stays inside the image bounds.
      const size = this.dragStartSize;
      next = {
        left: Math.max(0, Math.min(this.dragStartLeft + dx, maxW - size)),
        top: Math.max(0, Math.min(this.dragStartTop + dy, maxH - size)),
        size,
      };
    } else {
      // Resize: grow/shrink from the top-left corner (square, so use the larger of dx/dy),
      // clamped so it never overflows the image on either axis.
      const delta = Math.max(dx, dy);
      const maxSize = Math.min(maxW - this.dragStartLeft, maxH - this.dragStartTop);
      next = {
        left: this.dragStartLeft,
        top: this.dragStartTop,
        size: Math.max(40, Math.min(this.dragStartSize + delta, maxSize)),
      };
    }

    this._CropBoxState.update((state) => ({ ...state, [this.dragContentKey]: next }));
  }

  private onCropPointerUp(): void {
    if (!this.dragMode) return;
    const key = this.dragContentKey;
    this.dragMode = null;
    window.removeEventListener('pointermove', this.boundMove);
    window.removeEventListener('pointerup', this.boundUp);
    this.commitCropToPhoto(key); // persist the final box position/size onto the photo's _Crop
  }

  // The crop box is positioned in px against the rendered image, so it has to be
  // recomputed when the image resizes. Detached/zero-size images are skipped,
  // otherwise the crop maths would divide by 0 and corrupt the saved crop.
  private refitCropBoxes(): void {
    for (const [key, img] of this.previewImageEls) {
      if (!img.isConnected || !img.clientWidth) continue;
      const content = this.contentByControlName.get(key);
      if (content?._AllowCrop) this.resetCropBox(content);
    }
  }

  // Positions the crop box when a photo is first previewed: restores a saved crop (scaled to
  // the current rendered image size) or centers a default square covering ~70% of the image.
  private resetCropBox(content: C_FormContent): void {
    const img = this.previewImageEls.get(content._FormControlName);
    if (!img) return;

    const box = this.getRenderedImageBox(img);
    const photo = this.getSelectedPhoto(content);
    const savedCrop = photo?._Crop;

    let left: number, top: number, size: number;
    if (savedCrop) {
      const scaleX = box.width / img.naturalWidth;
      const scaleY = box.height / img.naturalHeight;
      size = Math.max(20, Math.min(savedCrop._Size * scaleX, Math.min(box.width, box.height)));
      left = Math.max(
        box.offsetX,
        Math.min(savedCrop._X * scaleX + box.offsetX, box.offsetX + box.width - size),
      );
      top = Math.max(
        box.offsetY,
        Math.min(savedCrop._Y * scaleY + box.offsetY, box.offsetY + box.height - size),
      );
    } else {
      size = Math.min(box.width, box.height) * 0.7;
      left = box.offsetX + (box.width - size) / 2;
      top = box.offsetY + (box.height - size) / 2;
    }

    this._CropBoxState.update((state) => ({
      ...state,
      [content._FormControlName]: { left, top, size },
    }));
    if (!savedCrop) this.commitCropToPhoto(content._FormControlName); // seed immediately so it's never left undefined
  }

  // Converts the on-screen crop box (CSS pixels within the rendered <img>) into natural-pixel
  // coordinates and saves it onto the currently-selected photo's _Crop.
  private commitCropToPhoto(controlName: string): void {
    const content = this.contentByControlName.get(controlName);
    const img = this.previewImageEls.get(controlName);
    if (!content || !img) return;

    const box = this.getRenderedImageBox(img);
    const state = this.getCropBox(content);
    const scaleX = img.naturalWidth / box.width;
    const scaleY = img.naturalHeight / box.height;

    const crop: I_CropRect = {
      _X: (state.left - box.offsetX) * scaleX,
      _Y: (state.top - box.offsetY) * scaleY,
      _Size: state.size * scaleX,
    };

    const control = this.getControl(content);
    const photos: I_PhotoItem[] = control.value ?? [];
    const selectedId = this.selectedPhotoIds()[controlName];
    const updated = photos.map((p) => (p._Id === selectedId ? { ...p, _Crop: crop } : p));

    control.setValue(updated);
    control.markAsDirty();
  }

  // Computes the actual rendered size/offset of an <img> under object-fit: contain, since
  // clientWidth/clientHeight include letterboxing that the crop math needs to account for.
  private getRenderedImageBox(img: HTMLImageElement) {
    const naturalRatio = img.naturalWidth / img.naturalHeight;
    const boxRatio = img.clientWidth / img.clientHeight;
    let width: number, height: number;

    if (naturalRatio > boxRatio) {
      width = img.clientWidth;
      height = width / naturalRatio;
    } else {
      height = img.clientHeight;
      width = height * naturalRatio;
    }

    return {
      width,
      height,
      offsetX: (img.clientWidth - width) / 2,
      offsetY: (img.clientHeight - height) / 2,
    };
  }

  // ===== Crop export (canvas-based) =====
  async getCroppedDataUrl(content: C_FormContent): Promise<string | null> {
    const photo = this.getSelectedPhoto(content);
    if (!photo?._Crop) return null;
    return this.cropImageToDataUrl(photo._Url, photo._Crop);
  }

  // Draws just the cropped square (in natural-pixel coords) onto an offscreen canvas and
  // returns it as a JPEG data URL.
  private cropImageToDataUrl(url: string, crop: I_CropRect): Promise<string> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(crop._Size);
        canvas.height = Math.round(crop._Size);
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('no canvas context'));
        ctx.drawImage(img, crop._X, crop._Y, crop._Size, crop._Size, 0, 0, crop._Size, crop._Size);
        resolve(canvas.toDataURL('image/jpeg', 0.9));
      };
      img.onerror = reject;
      img.src = url;
    });
  }

  getSelectedPhoto(content: C_FormContent): I_PhotoItem | null {
    const photos = this.getPhotos(content);
    if (!photos.length) return null;
    const selectedId = this.selectedPhotoIds()[content._FormControlName];
    return photos.find((p) => p._Id === selectedId) ?? photos[0]; // fall back to first photo
  }

  // ===== Tab navigation =====
  setActiveField(index: number): void {
    this.activeFieldIndex.set(index);
    setTimeout(() => this.updateScrollState());
  }

  // ===== Public API: patch / submit / reset =====
  // Patches the form with external data (e.g. loading an existing record). Plain string URLs
  // in photo fields are upgraded to full I_PhotoItem objects marked as existing, then any
  // lockable field that now has a value gets auto-locked (and cleared fields get unlocked).
  patch(values: Record<string, any>): void {
    const converted: Record<string, any> = { ...values };

    for (const field of this._FormFields()._Fields) {
      for (const content of field._Contents) {
        const value = converted[content._FormControlName];
        if (
          content._FormFieldType === E_FormContentType.PhotoVideo &&
          content._FormControlName in converted // only touch fields actually being patched
        ) {
          converted[content._FormControlName] = this.toPhotoItems(
            converted[content._FormControlName],
          );
        }
      }
    }

    // Patch values first, then decide lock state from what was actually patched in
    this._Form.patchValue(converted);

    const next = new Set(this.lockedFields());
    for (const field of this._FormFields()._Fields) {
      for (const content of field._Contents) {
        if (!content._Lockable) continue;

        const control = this.getControl(content);
        const hasValue = this.hasMeaningfulValue(converted[content._FormControlName]);

        if (hasValue) {
          next.add(content._FormControlName);
          control.disable();
        } else {
          next.delete(content._FormControlName);
          control.enable();
        }
      }
    }
    this.lockedFields.set(next);
  }

  private hasMeaningfulValue(value: any): boolean {
    if (value === null || value === undefined) return false;
    if (typeof value === 'string') return value.trim().length > 0;
    if (Array.isArray(value)) return value.length > 0;
    return true;
  }

  // ===== Control/layout helpers used by the template =====
  getControl(content: C_FormContent): FormControl {
    return this._Form.get(content._FormControlName) as FormControl;
  }

  getColumns(amount: number): number[] {
    return Array.from({ length: amount }, (_, i) => i + 1);
  }

  getColumnContents(
    contents: C_FormContent[],
    colIndex: number,
    totalCols: number,
  ): C_FormContent[] {
    return contents.filter((_, i) => i % totalCols === colIndex);
  }

  // Builds the submission payload from current form values. Photo fields are split into
  // existingUrls (already-uploaded) and newFiles (raw File objects to upload) so the caller
  // can decide how to handle each. `overrides` lets the caller inject/replace extra fields.
  toSubmit(overrides: Record<string, any> = {}) {
    const payload: Record<string, any> = {};

    this._FormFields()._Fields.forEach((field) => {
      field._Contents.forEach((content) => {
        if (content._FormFieldTemplate) return;

        if (content._FormFieldType === E_FormContentType.PhotoVideo) {
          const photos: I_PhotoItem[] = this.getControl(content).value ?? [];
          payload[content._FormControlName] = {
            existingUrls: photos.filter((p) => p._IsExisting).map((p) => p._Url),
            newFiles: photos.filter((p) => !p._IsExisting).map((p) => p._File!),
          };
          return;
        }

        payload[content._FormControlName] = this._Form.get(content._FormControlName)?.value ?? null;
      });
    });

    return { ...payload, ...overrides };
  }

  // ===== Validation =====
  getErrors(content: C_FormContent): string[] {
    const control = this.getControl(content);
    if (!control || !control.errors || !control.touched) return [];
    return Object.keys(control.errors).map((key) => content._ErrorMessages?.[key] ?? key);
  }

  reset(): void {
    this._Form.reset(this.getResetValues());
    this.setActiveField(0);
  }

  getSafeUrl(content: C_FormContent): string {
    const value = this.getControl(content).value ?? '';
    return /^https?:\/\//i.test(value) ? value : `https://${value}`;
  }

  // ===== Photo/video file handling =====
  getPhotos(content: C_FormContent): I_PhotoItem[] {
    const value = this.getControl(content)?.value;
    return Array.isArray(value) ? value : [];
  }

  onPhotoFilesSelected(content: C_FormContent, event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;

    let files = Array.from(input.files);

    if (content._MediaType === E_MediaType.Image) {
      files = files.filter((f) => f.type.startsWith('image/'));
    } else if (content._MediaType === E_MediaType.Video) {
      files = files.filter((f) => f.type.startsWith('video/'));
    }
    // Both: no filtering, no cap — accepts any mix of images/videos, multiple at once

    if (!files.length) {
      input.value = '';
      return;
    }

    const control = this.getControl(content);
    const current: I_PhotoItem[] = control.value ?? [];

    const newItems: I_PhotoItem[] = files.map((file) => ({
      _Id: crypto.randomUUID(),
      _Url: URL.createObjectURL(file),
      _File: file,
      _IsExisting: false,
      _MediaType: file.type.startsWith('video/') ? E_MediaType.Video : E_MediaType.Image,
    }));

    const combined = [...current, ...newItems]; // always append now, no replace-on-select for Both
    const capped = content._MaxPhotos ? combined.slice(0, content._MaxPhotos) : combined;

    control.setValue(capped);
    control.markAsDirty();
    input.value = '';

    const lastVisible = capped[capped.length - 1];
    if (lastVisible) this.selectPhoto(content, lastVisible);
  }

  removePhoto(content: C_FormContent, item: I_PhotoItem): void {
    const control = this.getControl(content);
    const current: I_PhotoItem[] = control.value ?? [];

    if (!item._IsExisting && item._Url) {
      URL.revokeObjectURL(item._Url); // release the blob: URL for newly-added (unsaved) files to avoid leaks
    }

    const remaining = current.filter((p) => p._Id !== item._Id);
    control.setValue(remaining);
    control.markAsDirty();

    // if the deleted photo was the one showing in the big preview, clear the stale reference
    if (this.selectedPhotoIds()[content._FormControlName] === item._Id) {
      this.selectedPhotoIds.update((map) => {
        const { [content._FormControlName]: _, ...rest } = map;
        return rest;
      });
    }
  }

  private getResetValues(): Record<string, any> {
    const values: Record<string, any> = {};
    for (const field of this._FormFields()._Fields) {
      for (const content of field._Contents) {
        if (content._FormFieldTemplate) continue;
        values[content._FormControlName] =
          content._FormFieldType === E_FormContentType.PhotoVideo
            ? this.toPhotoItems(content._FormFieldValue)
            : (content._FormFieldValue ?? null);
      }
    }
    return values;
  }

  private getEmbedUrl(url: string): string | null {
    const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]+)/);
    if (ytMatch) return `https://www.youtube.com/embed/${ytMatch[1]}`;

    const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
    if (vimeoMatch) return `https://player.vimeo.com/video/${vimeoMatch[1]}`;

    const driveMatch = url.match(/drive\.google\.com\/file\/d\/([\w-]+)/);
    if (driveMatch) return `https://drive.google.com/file/d/${driveMatch[1]}/preview`;

    return null;
  }

  getSafeEmbedUrl(url: string): SafeResourceUrl {
    const embedUrl = this.getEmbedUrl(url) ?? url;
    return this.sanitizer.bypassSecurityTrustResourceUrl(embedUrl);
  }

  private inferMediaType(url: string): E_MediaType {
    if (this.getEmbedUrl(url)) return E_MediaType.Embed;
    const path = url.split(/[?#]/)[0];
    return /\.(mp4|webm|mov|ogg|m4v)$/i.test(path) ? E_MediaType.Video : E_MediaType.Image;
  }

  FieldHasErrors(field: C_FormField): boolean {
    return field._Contents.some((content) => {
      const control = this.getControl(content);
      return control.invalid && (control.dirty || control.touched);
    });
  }

  getAcceptString(content: C_FormContent): string {
    switch (content._MediaType) {
      case E_MediaType.Image:
        return 'image/*';
      case E_MediaType.Video:
        return 'video/*';
      case E_MediaType.Both:
      default:
        return 'image/*,video/*';
    }
  }

  getUploadLabel(content: C_FormContent): string {
    switch (content._MediaType) {
      case E_MediaType.Image:
        return '+ Upload Photo';
      case E_MediaType.Video:
        return '+ Upload Video';
      case E_MediaType.Both:
      default:
        return '+ Upload Photo / Video';
    }
  }

  allowsMultiple(content: C_FormContent): boolean {
    // Both is single-file-at-a-time per the media type's contract; Image/Video-only fields can batch-select.
    return true;
  }

  // ===== Field lock/unlock (per-control disable, some fields are permanently locked once set) =====
  isLocked(content: C_FormContent): boolean {
    return this.lockedFields().has(content._FormControlName);
  }

  toggleLock(content: C_FormContent): void {
    const control = this.getControl(content);
    const next = new Set(this.lockedFields());
    const isCurrentlyLocked = next.has(content._FormControlName);

    if (isCurrentlyLocked && !content._CanUnlock) {
      return; // permanently locked — no-op
    }

    if (isCurrentlyLocked) {
      next.delete(content._FormControlName);
      control.enable();
    } else {
      next.add(content._FormControlName);
      control.disable();
    }

    this.lockedFields.set(next);
  }

  isPermanentlyLocked(content: C_FormContent): boolean {
    return this.isLocked(content) && !content._CanUnlock;
  }

  // ===== Tab strip horizontal scrolling =====
  scrollTabs(direction: 1 | -1): void {
    const el = this.tabsScrollContainer?.nativeElement;
    if (!el) return;

    el.scrollBy({ left: direction * (el.clientWidth * 0.7), behavior: 'smooth' });

    // scrollBy is async/animated — recheck a few times as it settles
    setTimeout(() => this.updateScrollState(), 50);
    setTimeout(() => this.updateScrollState(), 300);
  }

  updateScrollState(): void {
    const el = this.tabsScrollContainer?.nativeElement;
    if (!el) {
      this.canScrollLeft.set(false);
      this.canScrollRight.set(false);
      return;
    }

    const maxScroll = el.scrollWidth - el.clientWidth;
    this.canScrollLeft.set(el.scrollLeft > 2);
    this.canScrollRight.set(el.scrollLeft < maxScroll - 2);
  }
}
