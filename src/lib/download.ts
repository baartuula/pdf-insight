import type { Analysis } from '../../shared/schema';

export function toJson(analysis: Analysis): string {
  return JSON.stringify(analysis, null, 2);
}

export function downloadJson(analysis: Analysis): void {
  const url = URL.createObjectURL(new Blob([toJson(analysis)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${analysis.document.fileName.replace(/\.pdf$/i, '')}.json`;
  link.click();
  URL.revokeObjectURL(url);
}
