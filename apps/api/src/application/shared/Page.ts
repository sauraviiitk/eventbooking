export interface PageRequest {
  page: number;
  limit: number;
}

export interface Page<T> extends PageRequest {
  data: T[];
  total: number;
}
