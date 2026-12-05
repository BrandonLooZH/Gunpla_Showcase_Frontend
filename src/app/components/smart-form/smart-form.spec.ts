import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SmartForm } from './smart-form';

describe('SmartForm', () => {
  let component: SmartForm;
  let fixture: ComponentFixture<SmartForm>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SmartForm],
    }).compileComponents();

    fixture = TestBed.createComponent(SmartForm);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
