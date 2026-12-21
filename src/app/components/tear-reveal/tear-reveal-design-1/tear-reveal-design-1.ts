import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TearRevealBase } from '../tear-reveal-base';

@Component({
  imports: [],
  selector: 'app-tear-reveal-design-1',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[style.background-image]': 'bg()' },
  styleUrl: './tear-reveal-design-1.css',
  templateUrl: './tear-reveal-design-1.html',
})
export class TearRevealDesign1 extends TearRevealBase {
  readonly hint = input<string>('');
  protected readonly variant = 0;
  protected readonly tearLife = 2.8;
}
