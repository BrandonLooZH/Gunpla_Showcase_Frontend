import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MetricBlock4 } from './metric-block-4';

describe('MetricBlock4', () => {
  let component: MetricBlock4;
  let fixture: ComponentFixture<MetricBlock4>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MetricBlock4],
    }).compileComponents();

    fixture = TestBed.createComponent(MetricBlock4);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
