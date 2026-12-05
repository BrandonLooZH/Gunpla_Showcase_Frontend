import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SmartTableDefault } from './smart-table-default';

describe('SmartTableDefault', () => {
  let component: SmartTableDefault;
  let fixture: ComponentFixture<SmartTableDefault>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SmartTableDefault],
    }).compileComponents();

    fixture = TestBed.createComponent(SmartTableDefault);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
