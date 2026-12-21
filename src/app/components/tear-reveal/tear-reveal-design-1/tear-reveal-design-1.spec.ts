import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TearRevealDesign1 } from './tear-reveal-design-1';

describe('TearRevealDesign1', () => {
  let component: TearRevealDesign1;
  let fixture: ComponentFixture<TearRevealDesign1>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TearRevealDesign1],
    }).compileComponents();

    fixture = TestBed.createComponent(TearRevealDesign1);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
