export function formatDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('pl-PL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatAmount(value: number, currency: string): string {
  return value.toLocaleString('pl-PL', {
    style: 'currency',
    currency,
    currencyDisplay: 'code',
    useGrouping: 'always',
  });
}

export function formatLanguage(code: string): string {
  return new Intl.DisplayNames('pl', { type: 'language' }).of(code) ?? code;
}

/** Odmiana po liczbie: 1 strona, 2 strony, 5 stron. */
export function formatPages(count: number): string {
  const forms = { one: 'strona', few: 'strony', many: 'stron', other: 'strony' } as const;
  const rule = new Intl.PluralRules('pl').select(count) as keyof typeof forms;
  return `${count} ${forms[rule]}`;
}
