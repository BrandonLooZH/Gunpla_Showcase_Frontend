import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Navigation2 } from './navigation-2';

describe('Navigation2', () => {
  let component: Navigation2;
  let fixture: ComponentFixture<Navigation2>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Navigation2],
    }).compileComponents();

    fixture = TestBed.createComponent(Navigation2);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
