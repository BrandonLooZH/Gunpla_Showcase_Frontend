import { TemplateRef } from '@angular/core';

// Shared helper — put this near the top of the file, above the classes
function deriveInitials(text: string): string {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';
  if (words.length === 1) return words[0].charAt(0).toUpperCase();
  return (words[0].charAt(0) + words[words.length - 1].charAt(0)).toUpperCase();
}

export enum E_MetricBlockType {
  summarizedMetricBlock,
  listedMetricBlock,
  customMetricBlock,
}

interface I_SummariedMetricBlockValue {
  _DisplayTextColor?: string;
  _DisplayTextSize?: string;
}

// For summarized — single string display
export class C_MetricBlockValue_Summarized {
  _DisplayText: string;
  _DisplayTextColor?: string;
  _DisplayTextSize?: string;

  constructor(displayText: string, options: I_SummariedMetricBlockValue = {}) {
    this._DisplayText = displayText;
    this._DisplayTextColor = options._DisplayTextColor;
    this._DisplayTextSize = options._DisplayTextSize;
  }
}

interface I_ListedMetricBlockValue {
  _LabelColor?: string;
  _SubLabel?: string;
  _SubLabelColor?: string;
  _ShowIcon?: boolean;
  _Icon?: string;
  _IconColor?: string;
  _IconBackgroundColor?: string;
  _Photo?: string;
  _PhotoAlt?: string;
  _Initials?: string;
  _OnClick?: () => void;
}

// For list — array of items with icon + label
export class C_MetricBlockValue_Listed {
  _Label: string;
  _LabelColor?: string;
  _SubLabel?: string;
  _SubLabelColor?: string;
  _ShowIcon?: boolean;
  _Icon?: string;
  _IconColor?: string;
  _IconBackgroundColor?: string;
  _Photo?: string;
  _PhotoAlt?: string;
  _Initials?: string;
  _OnClick?: () => void;

  constructor(label: string, options: I_ListedMetricBlockValue = {}) {
    this._Label = label;
    this._LabelColor = options._LabelColor;
    this._SubLabel = options._SubLabel;
    this._SubLabelColor = options._SubLabelColor;
    this._ShowIcon = options._ShowIcon;
    this._Icon = options._Icon;
    this._IconColor = options._IconColor;
    this._IconBackgroundColor = options._IconBackgroundColor;
    this._Photo = options._Photo;
    this._PhotoAlt = options._PhotoAlt;
    this._Initials = options._Initials;
    this._OnClick = options._OnClick;
  }

  get _ResolvedInitials(): string {
    return this._Initials ?? deriveInitials(this._Label);
  }
}

interface I_MetricBlockMandatoryValues {
  _Title: string;
  _Value: C_MetricBlockValue_Summarized | C_MetricBlockValue_Listed[];
  _MetricBlockType: E_MetricBlockType;
}

interface I_MetricBlockOptions {
  _IconColor?: string;
  _IconBackgroundColor?: string;
  _OnClick?: () => void;
  _OnHover?: () => void;
  _OnHoverEnd?: () => void;
  _OnEdit?: () => void;
  _CustomTemplate?: TemplateRef<any>;
  _ColStart?: number;
  _RowStart?: number;
  _ColSpan?: number;
  _RowSpan?: number;
  _BackgroundColor?: string;
  _TitleSize?: string;
  _ForceNewRow?: boolean;
  _ShowIcon?: boolean;
  _Icon?: string;
  _ShowPhoto?: boolean;
  _Photo?: string;
  _PhotoAlt?: string;
  _Initials?: string;
}

export class C_MetricBlockDetails {
  _Title: string;
  _OnClick?: () => void;
  _OnHover?: () => void;
  _OnHoverEnd?: () => void;
  _OnEdit?: () => void;
  _Value: C_MetricBlockValue_Summarized | C_MetricBlockValue_Listed[];
  _MetricBlockType: E_MetricBlockType;
  _ShowIcon?: boolean;
  _Icon?: string;
  _IconColor?: string;
  _IconBackgroundColor?: string;
  _ShowPhoto?: boolean;
  _Photo?: string;
  _PhotoAlt?: string;
  _Initials?: string;
  _CustomTemplate?: TemplateRef<any>;
  _ColStart?: number;
  _RowStart?: number;
  _ColSpan?: number;
  _RowSpan?: number;
  _BackgroundColor?: string;
  _TitleSize?: string;
  _ForceNewRow?: boolean;

  constructor(
    mandotoryValues: I_MetricBlockMandatoryValues,
    optionalValues: I_MetricBlockOptions = {},
  ) {
    this._Title = mandotoryValues._Title;
    this._Value = mandotoryValues._Value;
    this._MetricBlockType = mandotoryValues._MetricBlockType;
    this._ShowIcon = optionalValues._ShowIcon;
    this._Icon = optionalValues._Icon;
    this._ShowPhoto = optionalValues._ShowPhoto;
    this._Photo = optionalValues._Photo;
    this._PhotoAlt = optionalValues._PhotoAlt;
    this._Initials = optionalValues._Initials;
    this._OnClick = optionalValues._OnClick;
    this._OnHover = optionalValues._OnHover;
    this._OnHoverEnd = optionalValues._OnHoverEnd;
    this._OnEdit = optionalValues._OnEdit;
    this._CustomTemplate = optionalValues._CustomTemplate;
    this._ColStart = optionalValues._ColStart;
    this._RowStart = optionalValues._RowStart;
    this._ColSpan = optionalValues._ColSpan ?? 1;
    this._RowSpan = optionalValues._RowSpan ?? 1;
    this._BackgroundColor = optionalValues._BackgroundColor;
    this._TitleSize = optionalValues._TitleSize;
    this._IconColor = optionalValues._IconColor;
    this._IconBackgroundColor = optionalValues._IconBackgroundColor;
    this._ForceNewRow = optionalValues._ForceNewRow ?? false;
  }

  get _ResolvedInitials(): string {
    return this._Initials ?? deriveInitials(this._Title);
  }

  get _ResolvedPhoto(): string {
    if (!this._Photo) return '';

    const value = this._Photo;

    // Already a data URI, absolute URL, or a path with a known image extension — pass through as-is
    if (
      value.startsWith('data:') ||
      value.startsWith('http://') ||
      value.startsWith('https://') ||
      value.startsWith('/') ||
      (value.includes('/') && /\.(png|jpe?g|gif|webp|svg)$/i.test(value))
    ) {
      return value;
    }

    // Otherwise assume it's a raw base64 string missing its data URI prefix
    return `data:image/png;base64,${value}`;
  }
}
