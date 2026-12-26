import { cloneDefaultBindings } from './settings.ts';
import type { AllKeyBindings } from './settings.ts';
import { EMPTY_INPUT } from './types.ts';
import type { PlayerInput } from './types.ts';

export class KeyboardInputTracker {
  private held = new Set<string>();
  private touchState: Partial<PlayerInput> = {};
  private bindings: AllKeyBindings = cloneDefaultBindings();
  private boundCodes = new Set<string>();
  private capturePaused = false;

  constructor() {
    this.rebuildBoundCodes();
  }

  public setBindings(bindings: AllKeyBindings): void {
    this.bindings = {
      primary: { ...bindings.primary },
      localP1: { ...bindings.localP1 },
      localP2: { ...bindings.localP2 },
    };
    this.rebuildBoundCodes();
    this.held.clear();
  }

  public setCapturePaused(paused: boolean): void {
    this.capturePaused = paused;
    if (paused) {
      this.held.clear();
    }
  }

  private rebuildBoundCodes(): void {
    const next = new Set<string>();
    for (const scheme of Object.values(this.bindings)) {
      for (const code of Object.values(scheme)) {
        if (code) next.add(code);
      }
    }
    this.boundCodes = next;
  }

  public attach(): void {
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.clearAll);
    document.addEventListener('visibilitychange', this.handleVisibility);
  }

  public detach(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.clearAll);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    this.clearAll();
  }

  public setTouchControl(key: keyof PlayerInput, active: boolean): void {
    this.touchState[key] = active;
  }

  public clearAll = (): void => {
    this.held.clear();
    this.touchState = {};
  };

  private handleVisibility = (): void => {
    if (document.hidden) {
      this.clearAll();
    }
  };

  private isTypingTarget(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (this.capturePaused || this.isTypingTarget(e.target)) return;
    if (
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight' ||
      e.code === 'Space' ||
      this.boundCodes.has(e.code)
    ) {
      e.preventDefault();
    }
    this.held.add(e.code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.held.delete(e.code);
  };

  // Primary scheme (used in Online & Solo)
  public readPrimaryInput(): PlayerInput {
    const h = this.held;
    const t = this.touchState;
    const b = this.bindings.primary;
    if (this.capturePaused) {
      return {
        left: Boolean(t.left),
        right: Boolean(t.right),
        up: Boolean(t.up),
        down: Boolean(t.down),
        slash: Boolean(t.slash),
        upSlash: Boolean(t.upSlash),
        heavy: Boolean(t.heavy),
        lunge: Boolean(t.lunge),
      };
    }
    return {
      left: h.has(b.left) || Boolean(t.left),
      right: h.has(b.right) || Boolean(t.right),
      up: h.has(b.up) || Boolean(t.up),
      down: h.has(b.down) || Boolean(t.down),
      slash: h.has(b.slash) || Boolean(t.slash),
      upSlash: h.has(b.upSlash) || Boolean(t.upSlash),
      heavy: h.has(b.heavy) || Boolean(t.heavy),
      lunge: h.has(b.lunge) || Boolean(t.lunge),
    };
  }

  // Local 2-Player shared keyboard scheme
  public readLocalP1Input(): PlayerInput {
    if (this.capturePaused) return cloneEmptyInput();
    const h = this.held;
    const b = this.bindings.localP1;
    return {
      left: h.has(b.left),
      right: h.has(b.right),
      up: h.has(b.up),
      down: h.has(b.down),
      slash: h.has(b.slash),
      upSlash: h.has(b.upSlash),
      heavy: h.has(b.heavy),
      lunge: h.has(b.lunge),
    };
  }

  public readLocalP2Input(): PlayerInput {
    if (this.capturePaused) return cloneEmptyInput();
    const h = this.held;
    const b = this.bindings.localP2;
    return {
      left: h.has(b.left),
      right: h.has(b.right),
      up: h.has(b.up),
      down: h.has(b.down),
      slash: h.has(b.slash),
      upSlash: h.has(b.upSlash),
      heavy: h.has(b.heavy),
      lunge: h.has(b.lunge),
    };
  }
}

export function inputsEqual(a: PlayerInput, b: PlayerInput): boolean {
  return (
    a.left === b.left &&
    a.right === b.right &&
    a.up === b.up &&
    a.down === b.down &&
    a.slash === b.slash &&
    a.upSlash === b.upSlash &&
    a.heavy === b.heavy &&
    a.lunge === b.lunge
  );
}

export function cloneEmptyInput(): PlayerInput {
  return { ...EMPTY_INPUT };
}
