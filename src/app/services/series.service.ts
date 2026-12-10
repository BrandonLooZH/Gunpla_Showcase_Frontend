import { Service, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from './environment';
import { I_ApiResponse } from './services.models';

export interface I_SeriesBase {
  series_name: string;
  series_short_form: string;
  series_images?: string[];
}

export interface I_SeriesInfo extends I_SeriesBase {
  series_id: number;
}

export type T_SeriesCreate = Omit<I_SeriesBase, 'series_images'>;
export type T_SeriesUpdate = Partial<T_SeriesCreate> & { series_id: number };

@Service()
export class SeriesService {
  private http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/series`;

  // shared across pages, filled by GetAllSeries()
  readonly series = signal<I_SeriesInfo[]>([]);

  // POST /series/register   (admin only, multiple images allowed)
  RegisterSeries(
    payload: T_SeriesCreate,
    images: File[] = [],
  ): Observable<I_ApiResponse<I_SeriesInfo>> {
    const form = new FormData();
    form.append('series_name', payload.series_name);
    form.append('series_short_form', payload.series_short_form);
    images.forEach((file) => form.append('files', file));

    return this.http
      .post<I_ApiResponse<I_SeriesInfo>>(`${this.baseUrl}/register`, form)
      .pipe(tap((res) => this.series.update((list) => [...list, res.data])));
  }

  // GET /series/all   (public)
  GetAllSeries(): Observable<I_ApiResponse<I_SeriesInfo[]>> {
    return this.http
      .get<I_ApiResponse<I_SeriesInfo[]>>(`${this.baseUrl}/all`)
      .pipe(tap((res) => this.series.set(res.data)));
  }

  // GET /series/:series_id   (public)
  GetTargetSeries(seriesId: number): Observable<I_ApiResponse<I_SeriesInfo>> {
    return this.http.get<I_ApiResponse<I_SeriesInfo>>(`${this.baseUrl}/${seriesId}`);
  }

  // PATCH /series/:series_id   (admin only; new images are APPENDED to series_images)
  UpdateTargetSeries(
    payload: T_SeriesUpdate,
    images: File[] = [],
  ): Observable<I_ApiResponse<I_SeriesInfo>> {
    const { series_id, ...fields } = payload;

    const form = new FormData();
    // only send what was actually provided
    Object.entries(fields).forEach(([key, value]) => {
      if (value !== undefined) form.append(key, String(value));
    });
    images.forEach((file) => form.append('files', file));

    return this.http
      .patch<I_ApiResponse<I_SeriesInfo>>(`${this.baseUrl}/${series_id}`, form)
      .pipe(
        tap((res) =>
          this.series.update((list) =>
            list.map((g) => (g.series_id === res.data.series_id ? res.data : g)),
          ),
        ),
      );
  }

  // DELETE /series/:series_id/images?url=...   (admin only; removes ONE image per call)
  DeleteTargetSeriesImage(
    seriesId: number,
    imageUrl: string,
  ): Observable<I_ApiResponse<I_SeriesInfo>> {
    return this.http
      .delete<I_ApiResponse<I_SeriesInfo>>(`${this.baseUrl}/${seriesId}/images`, {
        params: { url: imageUrl },
      })
      .pipe(
        tap((res) =>
          this.series.update((list) =>
            list.map((s) => (s.series_id === res.data.series_id ? res.data : s)),
          ),
        ),
      );
  }

  // DELETE /series/:series_id   (admin only; 409 if gunpla still use this series)
  DeleteTargetSeries(seriesId: number): Observable<I_ApiResponse<null>> {
    return this.http
      .delete<I_ApiResponse<null>>(`${this.baseUrl}/${seriesId}`)
      .pipe(tap(() => this.series.update((list) => list.filter((s) => s.series_id !== seriesId))));
  }
}
