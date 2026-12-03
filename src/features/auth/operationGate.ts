/** Ensures a finished request from an old session cannot release a newer request. */
export class OperationGate {
  private current: symbol | null = null;

  begin(): symbol | null {
    if (this.current) return null;
    return this.current = Symbol();
  }

  finish(operation: symbol): boolean {
    if (this.current !== operation) return false;
    this.current = null;
    return true;
  }

  reset(): void {
    this.current = null;
  }
}
