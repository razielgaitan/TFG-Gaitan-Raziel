export function computePageNumbers(totalPages: number, currentPage: number): number[] {
  if (totalPages <= 5) return Array.from({ length: totalPages }, (_, i) => i + 1);
  let start = Math.max(1, currentPage - 2);
  let end   = Math.min(totalPages, currentPage + 2);
  if (end - start < 4) {
    if (start === 1) end   = Math.min(totalPages, 5);
    else             start = Math.max(1, end - 4);
  }
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}
