import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TearRevealDesign2 } from './tear-reveal-design-2';

describe('TearRevealDesign2', () => {
  let component: TearRevealDesign2;
  let fixture: ComponentFixture<TearRevealDesign2>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TearRevealDesign2],
    }).compileComponents();

    fixture = TestBed.createComponent(TearRevealDesign2);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
