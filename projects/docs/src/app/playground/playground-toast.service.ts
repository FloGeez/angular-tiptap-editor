import { Injectable, signal } from "@angular/core";

export interface PlaygroundToast {
  id: number;
  message: string;
  type: "info" | "success" | "warning" | "error";
}

/**
 * Lightweight toast notification service for the Playground.
 * Uses SSR-safe timers so it never accesses window timers on the server.
 */
@Injectable({
  providedIn: "root",
})
export class PlaygroundToastService {
  private readonly _toasts = signal<PlaygroundToast[]>([]);
  private nextId = 0;

  readonly toasts = this._toasts.asReadonly();

  show(message: string, type: PlaygroundToast["type"] = "info", duration = 3000) {
    const id = this.nextId++;
    this._toasts.update(list => [...list, { id, message, type }]);

    if (typeof window !== "undefined") {
      window.setTimeout(() => this.dismiss(id), duration);
    }
  }

  dismiss(id: number) {
    this._toasts.update(list => list.filter(t => t.id !== id));
  }

  info(message: string) {
    this.show(message, "info");
  }

  success(message: string) {
    this.show(message, "success");
  }

  warning(message: string) {
    this.show(message, "warning");
  }

  error(message: string) {
    this.show(message, "error");
  }
}
