import { Component, inject, resource, signal } from '@angular/core';
import { GunplaService } from '../../services/gunpla.service';
import { NotificationService } from '../../components/notification/Service/notification.service';

@Component({
  imports: [],
  selector: 'app-dashboard',
  styleUrl: './dashboard.css',
  templateUrl: './dashboard.html',
})
export class Dashboard {
  private gunplaService = inject(GunplaService);
  private notificationService = inject(NotificationService);

  ngOnInit() {
    this.gunplaService.GetAllGunpla().subscribe({
      next: (result) => {
        this.gunplaService.gunplas.set(result.data);
      },
      error: (err) => {
        this.notificationService.error(err.error?.message ?? 'Failed to load gunpla');
      },
    });
  }
}
