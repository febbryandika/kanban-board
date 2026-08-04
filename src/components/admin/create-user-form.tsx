"use client";

import { useActionState, useEffect, useId, useRef } from "react";
import { UserPlus } from "lucide-react";
import { toast } from "sonner";

import { adminCreateUser } from "@/actions/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/boards/submit-button";

/** Generates a readable, reasonably strong temporary password so the admin
 * isn't tempted to invent a weak one. Uses crypto, not Math.random. */
function suggestPassword(): string {
  const words = [
    "amber", "brisk", "cobalt", "dusk", "ember", "flint", "grove", "harbor",
    "indigo", "juniper", "kelp", "lumen", "marble", "nimbus", "onyx", "quartz",
  ];
  const pick = () => {
    const n = new Uint32Array(1);
    crypto.getRandomValues(n);
    return words[n[0] % words.length];
  };
  const digits = new Uint32Array(1);
  crypto.getRandomValues(digits);
  return `${pick()}-${pick()}-${digits[0] % 9000 + 1000}`;
}

export function CreateUserForm() {
  const [state, formAction] = useActionState(adminCreateUser, undefined);
  const formRef = useRef<HTMLFormElement>(null);
  // Uncontrolled: `form.reset()` clears it on success, and "Suggest" writes
  // straight to the node. A controlled value would need a state reset inside
  // the success effect, which is exactly the pattern React warns about.
  const passwordRef = useRef<HTMLInputElement>(null);
  const nameId = useId();
  const emailId = useId();
  const passwordId = useId();

  useEffect(() => {
    if (state?.ok) {
      formRef.current?.reset();
      toast.success("Account created — share the password with them directly");
    }
  }, [state]);

  return (
    <section className="flex flex-col gap-3.5 rounded-xl border bg-card p-4">
      <div className="flex items-center gap-2">
        <UserPlus className="size-4 text-brand" aria-hidden />
        <h3 className="text-[14px] font-semibold">Add someone</h3>
      </div>

      <form
        ref={formRef}
        action={formAction}
        className="flex flex-col gap-3"
        // Browsers offer to save whatever gets typed here; this form creates
        // *other people's* credentials, so saving them to the admin's manager
        // would be wrong.
        autoComplete="off"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={nameId}>Name</Label>
            <Input
              id={nameId}
              name="name"
              required
              maxLength={60}
              placeholder="Ada Lovelace"
              autoComplete="off"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={emailId}>Email</Label>
            <Input
              id={emailId}
              name="email"
              type="email"
              required
              placeholder="ada@example.com"
              autoComplete="off"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor={passwordId}>Temporary password</Label>
          <div className="flex gap-2">
            <Input
              id={passwordId}
              ref={passwordRef}
              name="password"
              type="text"
              required
              minLength={8}
              maxLength={128}
              defaultValue=""
              placeholder="At least 8 characters"
              autoComplete="off"
              className="flex-1 font-mono text-[13px]"
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (passwordRef.current) {
                  passwordRef.current.value = suggestPassword();
                }
              }}
            >
              Suggest
            </Button>
          </div>
          <p className="text-[12px] text-muted-foreground">
            Shown in plain text on purpose — nothing emails it, so you need to
            read it and pass it on yourself.
          </p>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="role">Role</Label>
          <select
            id="role"
            name="role"
            defaultValue="user"
            className="h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <option value="user">Member — can use boards</option>
            <option value="admin">Admin — can also manage people</option>
          </select>
        </div>

        {state && !state.ok && (
          <p role="alert" className="text-[13px] text-destructive">
            {state.error.message}
          </p>
        )}

        <div>
          <SubmitButton pendingLabel="Creating…">Create account</SubmitButton>
        </div>
      </form>
    </section>
  );
}
