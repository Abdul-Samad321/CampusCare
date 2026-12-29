export type ServiceErrorStatus = 400 | 401 | 403 | 404 | 409 | 413 | 502;

export class ServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: ServiceErrorStatus,
  ) {
    super(message);
    this.name = "ServiceError";
  }
}
