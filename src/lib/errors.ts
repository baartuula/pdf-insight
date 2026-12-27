/** Błąd z gotowym komunikatem po polsku. `canRetry` mówi, czy ponowienie ma sens. */
export class AppError extends Error {
  constructor(
    message: string,
    readonly canRetry: boolean,
  ) {
    super(message);
  }
}
