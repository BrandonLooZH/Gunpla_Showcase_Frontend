import { Service, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from './environment';
import { I_ApiResponse } from './services.models';

interface I_GunplaBase {
  gunpla_series_id: number;
  gunpla_name: string;
  owner_id: number;
  gunpla_grade: number;
  gunpla_images?: string[];
  is_favorite?: boolean;
}

export interface I_GunplaInfo extends I_GunplaBase {
  gunpla_id: number;
}

export type T_GunplaCreate = Omit<I_GunplaBase, 'owner_id' | 'gunpla_images'>;
export type T_GunplaUpdate = Partial<T_GunplaCreate> & { gunpla_id: number };

@Service()
export class GunplaService {
  private http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/gunpla`;

  readonly gunplas = signal<I_GunplaInfo[]>([]);
  gradeId = signal<number | null>(null);
  seriesId = signal<number | null>(null);

  RegisterGunpla(
    payload: T_GunplaCreate,
    images: File[] = [],
  ): Observable<I_ApiResponse<I_GunplaInfo>> {
    const form = new FormData();
    form.append('gunpla_series_id', String(payload.gunpla_series_id));
    form.append('gunpla_name', payload.gunpla_name);
    form.append('gunpla_grade', String(payload.gunpla_grade));
    form.append('is_favorite', String(payload.is_favorite ?? false));
    images.forEach((file) => form.append('files', file));

    return this.http
      .post<I_ApiResponse<I_GunplaInfo>>(`${this.baseUrl}/register`, form)
      .pipe(tap((res) => this.gunplas.update((list) => [...list, res.data])));
  }

  // GunplaService
  GetAllGunpla(): Observable<I_ApiResponse<I_GunplaInfo[]>> {
    return this.http
      .get<I_ApiResponse<I_GunplaInfo[]>>(`${this.baseUrl}/all`)
      .pipe(tap((res) => this.gunplas.set(res.data)));
  }

  GetTargetGunpla(gunplaId: number): Observable<I_ApiResponse<I_GunplaInfo>> {
    return this.http.get<I_ApiResponse<I_GunplaInfo>>(`${this.baseUrl}/${gunplaId}`);
  }

  UpdateTargetGunpla(
    payload: T_GunplaUpdate,
    images: File[] = [],
  ): Observable<I_ApiResponse<I_GunplaInfo>> {
    const { gunpla_id, ...fields } = payload;

    const form = new FormData();
    // only send what was actually provided, so nothing gets reset by accident
    Object.entries(fields).forEach(([key, value]) => {
      if (value !== undefined) form.append(key, String(value));
    });
    images.forEach((file) => form.append('files', file));

    return this.http
      .patch<I_ApiResponse<I_GunplaInfo>>(`${this.baseUrl}/${gunpla_id}`, form)
      .pipe(
        tap((res) =>
          this.gunplas.update((list) =>
            list.map((g) => (g.gunpla_id === res.data.gunpla_id ? res.data : g)),
          ),
        ),
      );
  }

  DeleteTargetGunpla(gunplaId: number): Observable<I_ApiResponse<null>> {
    return this.http
      .delete<I_ApiResponse<null>>(`${this.baseUrl}/${gunplaId}`)
      .pipe(tap(() => this.gunplas.update((list) => list.filter((g) => g.gunpla_id !== gunplaId))));
  }

  // removes ONE image per call; returns the updated gunpla
  DeleteTargetGunplaImages(
    gunplaId: number,
    imageUrl: string,
  ): Observable<I_ApiResponse<I_GunplaInfo>> {
    return this.http
      .delete<I_ApiResponse<I_GunplaInfo>>(`${this.baseUrl}/${gunplaId}/images`, {
        params: { url: imageUrl },
      })
      .pipe(
        tap((res) =>
          this.gunplas.update((list) =>
            list.map((g) => (g.gunpla_id === res.data.gunpla_id ? res.data : g)),
          ),
        ),
      );
  }
}
