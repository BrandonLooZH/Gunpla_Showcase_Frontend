export interface I_ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}