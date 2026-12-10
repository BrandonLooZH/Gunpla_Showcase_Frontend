import { Service, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from './environment';
import { I_ApiResponse } from './services.models';

export interface I_GradeBase {
  grade_name: string;
  grade_image?: string;
}

export interface I_GradeInfo extends I_GradeBase {
  grade_id: number;
}

export type T_GradeCreate = Omit<I_GradeBase, 'grade_image'>;
export type T_GradeUpdate = Partial<T_GradeCreate> & { grade_id: number };

@Service()
export class GradesService {
  private http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/grades`;

  // shared across pages, filled by GetAllGrades()
  readonly grades = signal<I_GradeInfo[]>([]);

  // POST /grades/register   (admin only, max 1 image)
  RegisterGrade(
    payload: T_GradeCreate,
    image: File | null = null,
  ): Observable<I_ApiResponse<I_GradeInfo>> {
    const form = new FormData();
    form.append('grade_name', payload.grade_name);
    if (image) form.append('files', image);

    return this.http
      .post<I_ApiResponse<I_GradeInfo>>(`${this.baseUrl}/register`, form)
      .pipe(tap((res) => this.grades.update((list) => [...list, res.data])));
  }

  // GET /grades/all   (public)
  GetAllGrades(): Observable<I_ApiResponse<I_GradeInfo[]>> {
    return this.http
      .get<I_ApiResponse<I_GradeInfo[]>>(`${this.baseUrl}/all`)
      .pipe(tap((res) => this.grades.set(res.data)));
  }

  // GET /grades/:grade_id   (public)
  GetTargetGrade(gradeId: number): Observable<I_ApiResponse<I_GradeInfo>> {
    return this.http.get<I_ApiResponse<I_GradeInfo>>(`${this.baseUrl}/${gradeId}`);
  }

  // PATCH /grades/:grade_id   (admin only; a new image REPLACES the current one)
  UpdateTargetGrade(
    payload: T_GradeUpdate,
    image: File | null = null,
  ): Observable<I_ApiResponse<I_GradeInfo>> {
    const { grade_id, ...fields } = payload;

    const form = new FormData();
    // only send what was actually provided
    Object.entries(fields).forEach(([key, value]) => {
      if (value !== undefined) form.append(key, String(value));
    });
    if (image) form.append('files', image);

    return this.http
      .patch<I_ApiResponse<I_GradeInfo>>(`${this.baseUrl}/${grade_id}`, form)
      .pipe(
        tap((res) =>
          this.grades.update((list) =>
            list.map((g) => (g.grade_id === res.data.grade_id ? res.data : g)),
          ),
        ),
      );
  }

  // DELETE /grades/:grade_id   (admin only; 409 if gunpla still use this grade)
  DeleteTargetGrade(gradeId: number): Observable<I_ApiResponse<null>> {
    return this.http
      .delete<I_ApiResponse<null>>(`${this.baseUrl}/${gradeId}`)
      .pipe(tap(() => this.grades.update((list) => list.filter((g) => g.grade_id !== gradeId))));
  }

  // DELETE /grades/:grade_id/image   (admin only; clears the image)
  DeleteTargetGradeImage(gradeId: number): Observable<I_ApiResponse<I_GradeInfo>> {
    return this.http
      .delete<I_ApiResponse<I_GradeInfo>>(`${this.baseUrl}/${gradeId}/image`)
      .pipe(
        tap((res) =>
          this.grades.update((list) =>
            list.map((g) => (g.grade_id === res.data.grade_id ? res.data : g)),
          ),
        ),
      );
  }
}
