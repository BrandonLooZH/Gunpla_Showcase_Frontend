import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Gunpla } from './gunpla';

describe('Gunpla', () => {
  let component: Gunpla;
  let fixture: ComponentFixture<Gunpla>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Gunpla],
    }).compileComponents();

    fixture = TestBed.createComponent(Gunpla);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
