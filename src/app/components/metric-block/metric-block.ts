import { Component, input, TemplateRef } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import {
  C_MetricBlockDetails,
  C_MetricBlockValue_Listed,
  C_MetricBlockValue_Summarized,
  E_MetricBlockType,
} from './metric-block.models';

@Component({
  selector: 'app-metric-block',
  imports: [NgTemplateOutlet],
  templateUrl: './metric-block.html',
  styleUrl: './metric-block.css',
})
export class MetricBlock {
  _MetricBlocks = input.required<C_MetricBlockDetails[]>();
  actionsTemplate = input<TemplateRef<{ $implicit: C_MetricBlockDetails }>>();

  protected readonly E_MetricBlockType = E_MetricBlockType;

  asSummarized(value: any): C_MetricBlockValue_Summarized {
    return value as C_MetricBlockValue_Summarized;
  }

  asListed(value: any): C_MetricBlockValue_Listed[] {
    return value as C_MetricBlockValue_Listed[];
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

  gridColumn(block: C_MetricBlockDetails): string {
    const span = block._ColSpan ?? 1;
    return block._ColStart ? `${block._ColStart} / span ${span}` : `span ${span}`;
  }

  gridRow(block: C_MetricBlockDetails): string {
    const span = block._RowSpan ?? 1;
    if (block._RowStart) return `${block._RowStart} / span ${span}`;
    return `span ${span}`;
  }
}
