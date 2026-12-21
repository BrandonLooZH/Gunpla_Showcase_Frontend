import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CarouselDesign5 } from './carousel-design-5';

describe('CarouselDesign5', () => {
  let component: CarouselDesign5;
  let fixture: ComponentFixture<CarouselDesign5>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CarouselDesign5],
    }).compileComponents();

    fixture = TestBed.createComponent(CarouselDesign5);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
