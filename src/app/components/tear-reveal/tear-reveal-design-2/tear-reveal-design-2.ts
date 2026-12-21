import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TearRevealBase } from '../tear-reveal-base';

@Component({
  imports: [],
  selector: 'app-tear-reveal-design-2',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[style.background-image]': 'bg()' },
  styleUrl: './tear-reveal-design-2.css',
  templateUrl: './tear-reveal-design-2.html',
})
export class TearRevealDesign2 extends TearRevealBase {
  protected readonly variant = 1;
  protected readonly tearLife = 3.6;
}
