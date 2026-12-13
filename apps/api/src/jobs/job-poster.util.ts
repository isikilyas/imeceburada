/**
 * Bir JobPosting'in sahibi (ilanı açan taraf) COMPANY ya da SUBCONTRACTOR olabilir —
 * tam olarak biri (job.company ya da job.postingSubcontractor) dolu olur. Bu yardımcı
 * ownership/mesajlaşma/yorum/bildirim kodunun hangi taraf dolu olursa olsun aynı şekilde
 * çalışmasını sağlar.
 */
export interface JobPoster {
  userId: string;
  notifyByEmail: boolean;
}

export function resolveJobPoster<T extends JobPoster>(job: { company: T | null; postingSubcontractor: T | null }): T | null {
  return job.company ?? job.postingSubcontractor ?? null;
}
