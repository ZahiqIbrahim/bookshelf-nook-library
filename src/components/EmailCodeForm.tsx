import { useState, type FormEvent } from "react";
import { Field, Spinner } from "@/components/ui-basic";
import { parseApiError } from "@/lib/api";

type Props = {
  prefix: string;
  signup?: boolean;
  initialEmail?: string;
  sendCode: (email: string, userName?: string) => Promise<unknown>;
  verifyCode: (email: string, code: string) => Promise<void>;
};

export function EmailCodeForm({ prefix, signup, initialEmail = "", sendCode, verifyCode }: Props) {
  const [email, setEmail] = useState(initialEmail);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (sent) {
        await verifyCode(email.trim(), code);
      } else {
        await sendCode(email.trim(), signup ? name.trim() : undefined);
        setCode("");
        setSent(true);
        setMessage("If this address can sign in, a six-digit code will arrive shortly.");
      }
    } catch (failure) {
      const result = parseApiError(failure, "Could not sign in.");
      setError(result.status === 503 ? "Email sign-in is unavailable right now." : result.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      {signup && !sent && (
        <Field id={prefix + "-name"} label="Display name">
          <input id={prefix + "-name"} autoComplete="name" required maxLength={100}
            value={name} onChange={(event) => setName(event.target.value)} />
        </Field>
      )}
      <Field id={prefix + "-email"} label="Email">
        <input id={prefix + "-email"} type="email" autoComplete="email" required maxLength={254}
          readOnly={sent} value={email} onChange={(event) => setEmail(event.target.value)} />
      </Field>
      {sent && (
        <Field id={prefix + "-code"} label="Six-digit code">
          <input id={prefix + "-code"} inputMode="numeric" autoComplete="one-time-code"
            pattern="[0-9]{6}" maxLength={6} required autoFocus value={code}
            onChange={(event) => setCode(event.target.value)} />
        </Field>
      )}
      {message && <p className="small" role="status">{message}</p>}
      {error && <p className="error-text" role="alert">{error}</p>}
      <button className="btn btn--primary btn--block" disabled={busy}>
        {busy ? <Spinner /> : sent ? "Sign in" : "Send code"}
      </button>
      {sent && (
        <button type="button" className="btn btn--sm" disabled={busy} onClick={() => {
          setSent(false);
          setMessage("");
          setError("");
        }}>Change email or request a new code</button>
      )}
    </form>
  );
}
