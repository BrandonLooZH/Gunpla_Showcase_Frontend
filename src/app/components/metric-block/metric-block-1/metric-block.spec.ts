import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MetricBlock } from './metric-block';

describe('MetricBlock', () => {
  let component: MetricBlock;
  let fixture: ComponentFixture<MetricBlock>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MetricBlock]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MetricBlock);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
