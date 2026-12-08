import { Service } from '@angular/core';
import { Component, inject, resource, signal } from '@angular/core';
import { GradesService } from './grades.service';
import { SeriesService } from './series.service';
import { GunplaService } from './gunpla.service';
import { NotificationService } from '../components/notification/Service/notification.service';

@Service()
export class SharedService {
  private _GradesService = inject(GradesService);
  private _SeriesService = inject(SeriesService);
  private _GunplaService = inject(GunplaService);
  private _Notification = inject(NotificationService);

  LoadAllData() {
    this._GradesService.GetAllGrades().subscribe({
      next: (result) => {
        this._GradesService.grades.set(result.data);
      },
      error: (err) => {
        this._Notification.error(err.error?.message ?? 'Failed to load gunpla');
      },
    });
    this._SeriesService.GetAllSeries().subscribe({
      next: (result) => {
        this._SeriesService.series.set(result.data);
      },
      error: (err) => {
        this._Notification.error(err.error?.message ?? 'Failed to load gunpla');
      },
    });
    this._GunplaService.GetAllGunpla().subscribe({
      next: (result) => {
        this._GunplaService.gunplas.set(result.data);
      },
      error: (err) => {
        this._Notification.error(err.error?.message ?? 'Failed to load gunpla');
      },
    });
  }
}
