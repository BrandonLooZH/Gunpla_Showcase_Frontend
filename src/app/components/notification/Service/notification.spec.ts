import { TestBed } from '@angular/core/testing';
import { NotificationService } from './notification.service';

describe('Notification', () => {
  let _Service: Notification;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    _Service = TestBed.inject(Notification);
  });

  it('should be created', () => {
    expect(_Service).toBeTruthy();
  });
});
