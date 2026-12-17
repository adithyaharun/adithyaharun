import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { sfx } from "../lib/sfx";

export type MenuItem =
  | { label: string; shortcut?: string; disabled?: boolean; checked?: boolean; action?: () => void }
  | "separator";

export type Menu = { id: string; label: string; items: MenuItem[] };

export function Menubar({ menus: own, system, right, app = "APRDTH" }: { menus: Menu[]; system?: Menu; right?: ReactNode; app?: string }) {
  const menus = system ? [system, ...own] : own;
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => setOpen(null), [app]);
  const bar = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!bar.current?.contains(e.target as Node)) setOpen(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopImmediatePropagation();
      const id = open;
      setOpen(null);
      bar.current?.querySelector<HTMLButtonElement>(`[data-menu="${id}"]`)?.focus();
    };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    bar.current?.querySelector<HTMLButtonElement>(`[data-list="${open}"] button:not(:disabled)`)?.focus();
  }, [open]);

  const shift = (dir: number) => {
    const i = menus.findIndex((m) => m.id === open);
    setOpen(menus[(i + dir + menus.length) % menus.length].id);
  };

  const onListKey = (e: ReactKeyboardEvent<HTMLUListElement>) => {
    const items = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")];
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === "ArrowDown") items[(i + 1) % items.length]?.focus();
    else if (e.key === "ArrowUp") items[(i - 1 + items.length) % items.length]?.focus();
    else if (e.key === "ArrowRight") shift(1);
    else if (e.key === "ArrowLeft") shift(-1);
    else return;
    e.preventDefault();
  };

  return (
    <header ref={bar} className="menubar" role="menubar">
      {!system && (
        <span className="menubar-logo" aria-hidden="true">
          ◆ <span className="menubar-app">{app}</span>
        </span>
      )}
      {menus.map((m) => (
        <div key={m.id} className="relative">
          <button
            type="button"
            role="menuitem"
            data-menu={m.id}
            aria-haspopup="menu"
            aria-expanded={open === m.id}
            aria-label={m === system ? m.label : undefined}
            className={m === system ? "menu-title menubar-logo" : "menu-title"}
            onClick={() => {
              sfx.tap();
              setOpen(open === m.id ? null : m.id);
            }}
            onPointerEnter={() => open && open !== m.id && setOpen(m.id)}
          >
            {m === system ? (
              <>
                ◆ <span className="menubar-app">{app}</span>
              </>
            ) : (
              m.label
            )}
          </button>
          {open === m.id && (
            <ul role="menu" aria-label={m.label} data-list={m.id} className="menu" onKeyDown={onListKey}>
              {m.items.map((item, i) =>
                item === "separator" ? (
                  <li key={i} role="separator" className="menu-sep" />
                ) : (
                  <li key={item.label} role="none">
                    <button
                      type="button"
                      role={item.checked === undefined ? "menuitem" : "menuitemcheckbox"}
                      aria-checked={item.checked}
                      disabled={item.disabled}
                      className="menu-item"
                      onClick={() => {
                        sfx.blip();
                        setOpen(null);
                        item.action?.();
                      }}
                    >
                      <span>
                        <span className="inline-block w-4">{item.checked ? "√" : ""}</span>
                        {item.label}
                      </span>
                      {item.shortcut && <span className="opacity-60">{item.shortcut}</span>}
                    </button>
                  </li>
                ),
              )}
            </ul>
          )}
        </div>
      ))}
      <span className="ml-auto flex items-center gap-3">{right}</span>
    </header>
  );
}
