import { TemplateRef } from '@angular/core';
import { ValidatorFn, AsyncValidatorFn } from '@angular/forms';

// ===== Field type enum — determines which Kendo control renders for a C_FormContent =====
export enum E_FormContentType {
  Text = 'Text',
  Number = 'Number',
  Password = 'Password',
  Dropdown = 'Dropdown',
  ComboBox = 'ComboBox',
  DatePicker = 'DatePicker',
  Switch = 'Switch',
  TextArea = 'TextArea',
  MaskedText = 'MaskedTextbox',
  Multiselect = 'MultiSelect',
  Checkbox = 'Checkbox',
  PhotoVideo = 'PhotoVideo',
  Label = 'Label',
  URL = 'URL',
}

// ===== Photo/video field types =====
export enum E_MediaType {
  Image = 'image',
  Video = 'video',
  Both = 'both', // allows both image and video uploads, multiple files at once
  Embed = 'embed', // external platform link (YouTube, Vimeo, Google Drive) rendered via iframe
}

export interface I_CropRect {
  _X: number; // natural-pixel space
  _Y: number;
  _Size: number;
}

export interface I_PhotoItem {
  _Id: string;
  _Url: string; // object URL (new) or server URL (existing) — used for the <img> preview
  _File?: File; // only present for newly-added photos
  _IsExisting: boolean;
  _MediaType: E_MediaType;
  _Crop?: I_CropRect;
}

export interface I_PhotoSelectionEvent {
  content: C_FormContent;
  photo: I_PhotoItem | null;
}

export enum E_CropShape {
  Square = 'square',
  Circle = 'circle',
}

// ===== C_FormContent — a single field within a C_FormField =====
interface I_FormContentOptions {
  _Masktype?: any;
  _Validators?: ValidatorFn[];
  _ErrorMessages?: Record<string, string>;
  _AsyncValidators?: AsyncValidatorFn[];
  _Options?: any[];
  _Template?: TemplateRef<any>;
  _MaxPhotos?: number;
  _Lockable?: boolean;
  _DefaultLocked?: boolean;
  _CanUnlock?: boolean;
  _AllowCrop?: boolean;
  _CropShape?: E_CropShape;
  _MediaType?: E_MediaType;
}

export class C_FormContent {
  _FormFieldText: string;
  _FormControlName: string;
  _FormFieldValue: any;
  _FormFieldType: E_FormContentType | TemplateRef<any>;
  _FormFieldOptions?: any[];
  _MaskedType?: any;
  _Validators?: ValidatorFn[];
  _AsyncValidators?: AsyncValidatorFn[];
  _ErrorMessages?: Record<string, string>;
  _MaxPhotos?: number;
  _Lockable?: boolean;
  _DefaultLocked?: boolean;
  _CanUnlock?: boolean;
  _AllowCrop?: boolean;
  _CropShape?: E_CropShape;
  _MediaType?: E_MediaType;

  constructor(
    formFieldText: string,
    formControlName: string,
    formFieldValue: any,
    formFieldType: E_FormContentType | TemplateRef<any> = E_FormContentType.Text,
    opts: I_FormContentOptions = {},
  ) {
    this._FormFieldText = formFieldText;
    this._FormControlName = formControlName.toLowerCase().replace(/\s+/g, '_'); // normalize to a safe, unique FormControl key
    this._FormFieldValue = formFieldValue;
    this._FormFieldType = formFieldType;
    this._FormFieldOptions = opts._Options;
    this._MaskedType = opts._Masktype;
    this._Validators = opts._Validators;
    this._ErrorMessages = opts._ErrorMessages;
    this._AsyncValidators = opts._AsyncValidators;
    this._MaxPhotos = opts._MaxPhotos;
    this._Lockable = opts._Lockable;
    this._DefaultLocked = opts._DefaultLocked;
    this._CanUnlock = opts._CanUnlock;
    this._AllowCrop = opts._AllowCrop ?? false;
    this._CropShape = opts._CropShape ?? E_CropShape.Square;
    this._MediaType = opts._MediaType ?? E_MediaType.Both;
  }

  // Lets a caller pass a TemplateRef instead of an E_FormContentType for fully custom fields.
  get _FormFieldTemplate(): TemplateRef<any> | null {
    return this._FormFieldType instanceof TemplateRef ? this._FormFieldType : null;
  }
}

// ===== C_FormField — a group of C_FormContent fields, shown as one section or one tab =====
interface I_FormFieldOptionalParams {
  _TabColor?: string;
  _FieldColumnsAmount?: number;
  _ShowIf?: boolean | (() => boolean);
}

interface I_FormFieldRequiredParams {
  _FieldName: string;
  _Contents: C_FormContent[];
}

export class C_FormField {
  _FieldName: string;
  _TabColor?: string;
  _FieldColumnsAmount?: number = 1;
  _Contents: C_FormContent[];
  _ShowIf?: boolean | (() => boolean);

  constructor(requiredParams: I_FormFieldRequiredParams, opts: I_FormFieldOptionalParams = {}) {
    this._FieldName = requiredParams._FieldName;
    this._Contents = requiredParams._Contents;
    this._TabColor = opts._TabColor;
    this._FieldColumnsAmount = opts._FieldColumnsAmount ?? 1;
    this._ShowIf = opts._ShowIf ?? true;
  }

  // Supports both a static boolean and a function, so visibility can react to live app state.
  get isVisible(): boolean {
    return typeof this._ShowIf === 'function' ? this._ShowIf() : (this._ShowIf ?? true);
  }
}

// ===== C_Form — top-level schema passed into <app-smart-form> =====
export class C_Form {
  _Width: number = 100;
  _Fields: C_FormField[];

  constructor(width: number, fields: C_FormField[]) {
    this._Width = width;
    this._Fields = fields;
  }
}

// ===== Footer action buttons =====
export enum E_ButtonVariant {
  Primary = 'primary', // main confirm action (Save, Submit) — solid accent fill
  Secondary = 'secondary', // neutral dismiss action (Cancel, Close) — outlined
  Danger = 'danger', // destructive action (Delete, Remove) — red outline
}

export class C_SmartFormButton {
  _Text: string;
  _Click: () => void;
  _Variant: E_ButtonVariant;

  constructor(
    text: string,
    click: () => void = () => {},
    variant: E_ButtonVariant = E_ButtonVariant.Primary,
  ) {
    this._Text = text;
    this._Click = click;
    this._Variant = variant;
  }

  get _VariantClass(): string {
    switch (this._Variant) {
      case E_ButtonVariant.Secondary:
        return 'btn-secondary';
      case E_ButtonVariant.Danger:
        return 'btn-danger';
      case E_ButtonVariant.Primary:
      default:
        return 'btn-primary';
    }
  }
}
