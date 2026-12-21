import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CarouselDesign6 } from './carousel-design-6';

describe('CarouselDesign6', () => {
  let component: CarouselDesign6;
  let fixture: ComponentFixture<CarouselDesign6>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CarouselDesign6],
    }).compileComponents();

    fixture = TestBed.createComponent(CarouselDesign6);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
