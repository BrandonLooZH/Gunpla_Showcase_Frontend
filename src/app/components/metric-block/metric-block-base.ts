import { Directive, input, TemplateRef } from '@angular/core';
import {
  C_MetricBlockDetails,
  C_MetricBlockValue_Listed,
  C_MetricBlockValue_Summarized,
  E_MetricBlockType,
} from './metric-block.models';

@Directive()
export abstract class MetricBlockBase {
  _MetricBlocks = input.required<C_MetricBlockDetails[]>();
  actionsTemplate = input<TemplateRef<{ $implicit: C_MetricBlockDetails }>>();

  protected readonly E_MetricBlockType = E_MetricBlockType;

  asSummarized(value: any): C_MetricBlockValue_Summarized {
    return value as C_MetricBlockValue_Summarized;
  }

  asListed(value: any): C_MetricBlockValue_Listed[] {
    return value as C_MetricBlockValue_Listed[];
  }

  /** Drives the chip tint, edge stripe, list dots and hover border */
  accent(x: { _IconBackgroundColor?: string }): string {
    return x._IconBackgroundColor || 'var(--color-accent)';
  }

  handleClick(block: C_MetricBlockDetails): void {
    block._OnClick?.();
  }

  handleHover(block: C_MetricBlockDetails): void {
    block._OnHover?.();
  }

  handleHoverEnd(block: C_MetricBlockDetails): void {
    block._OnHoverEnd?.();
  }

  handleEdit(block: C_MetricBlockDetails): void {
    block._OnEdit?.();
  }

  gridColumn(block: C_MetricBlockDetails): string {
    const span = block._ColSpan ?? 1;
    return block._ColStart ? `${block._ColStart} / span ${span}` : `span ${span}`;
  }

  gridRow(block: C_MetricBlockDetails): string {
    const span = block._RowSpan ?? 1;
    return block._RowStart ? `${block._RowStart} / span ${span}` : `span ${span}`;
  }
}
