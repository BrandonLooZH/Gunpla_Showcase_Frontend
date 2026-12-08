import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CarouselDesign2 } from './carousel-design-2';

describe('CarouselDesign2', () => {
  let component: CarouselDesign2;
  let fixture: ComponentFixture<CarouselDesign2>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CarouselDesign2],
    }).compileComponents();

    fixture = TestBed.createComponent(CarouselDesign2);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
