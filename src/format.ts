import { dayDate } from '../shared/model';

export const longDate = (date: string) =>
  dayDate(date).toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' });
