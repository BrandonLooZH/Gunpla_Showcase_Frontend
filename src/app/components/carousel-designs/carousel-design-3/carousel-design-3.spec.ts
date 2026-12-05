import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CarouselDesign3 } from './carousel-design-3';

describe('CarouselDesign3', () => {
  let component: CarouselDesign3;
  let fixture: ComponentFixture<CarouselDesign3>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CarouselDesign3],
    }).compileComponents();

    fixture = TestBed.createComponent(CarouselDesign3);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
