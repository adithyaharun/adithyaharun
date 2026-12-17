import { forwardRef, type InputHTMLAttributes } from "react";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type"> & {
  value: string;
  onValue: (value: string) => void;
};

// Plain text input masked by hand so password managers don't treat it as a login field.
export const SecretInput = forwardRef<HTMLInputElement, Props>(function SecretInput({ value, onValue, ...rest }, ref) {
  return (
    <input
      ref={ref}
      {...rest}
      type="text"
      autoComplete="off"
      autoCorrect="off"
      autoCapitalize="none"
      spellCheck={false}
      data-1p-ignore=""
      data-lpignore="true"
      data-bwignore=""
      data-form-type="other"
      value={"*".repeat(value.length)}
      onChange={(e) => {
        const next = e.target.value;
        onValue(next.length < value.length ? value.slice(0, next.length) : value + next.slice(value.length));
      }}
      onSelect={(e) => {
        const el = e.currentTarget;
        const end = el.value.length;
        if (el.selectionStart !== end || el.selectionEnd !== end) el.setSelectionRange(end, end);
      }}
    />
  );
});
