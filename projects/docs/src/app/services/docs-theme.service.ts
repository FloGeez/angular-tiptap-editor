import { Injectable, PLATFORM_ID, inject, signal, effect } from "@angular/core";
import { isPlatformBrowser } from "@angular/common";

const THEME_KEY = "ate-docs-dark-mode";

@Injectable({ providedIn: "root" })
export class DocsThemeService {
  private platformId = inject(PLATFORM_ID);
  private readonly _darkMode = signal<boolean>(this.loadInitial());
  readonly darkMode = this._darkMode.asReadonly();

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      const initialDark = this._darkMode();
      document.documentElement.classList.toggle("dark", initialDark);
      document.body.classList.toggle("dark", initialDark);
    }

    effect(() => {
      const dark = this._darkMode();
      if (!isPlatformBrowser(this.platformId)) {
        return;
      }
      try {
        localStorage.setItem(THEME_KEY, dark ? "1" : "0");
      } catch {
        // Ignore storage restrictions
      }
      document.documentElement.classList.toggle("dark", dark);
      document.body.classList.toggle("dark", dark);
    });
  }

  toggle() {
    this._darkMode.update(v => !v);
  }

  private loadInitial(): boolean {
    if (!isPlatformBrowser(this.platformId)) {
      return false;
    }
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === "1") {
        return true;
      }
      if (saved === "0") {
        return false;
      }
    } catch {
      // Ignore storage restrictions
    }
    return false;
  }
}
