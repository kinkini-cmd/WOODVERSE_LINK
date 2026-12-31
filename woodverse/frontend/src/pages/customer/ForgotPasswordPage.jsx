import { Mail } from "lucide-react";
import { navigate } from "../../utils";
import { BrandLogo } from "../../components/BrandLogo";
import { AuthShell } from "./LoginPage";

const SUPPORT_EMAIL = "hello@woodverse.example";

// Reset emails are not set up yet, so this page points to support instead of pretending
// that a message was sent.
export function ForgotPasswordPage() {
  return (
    <AuthShell>
      <div className="flex min-h-[760px] flex-col px-16 py-12 max-lg:min-h-0 max-sm:px-7 max-sm:py-10">
        <button type="button" onClick={() => navigate("/")} className="w-fit text-left">
          <BrandLogo imageClassName="h-12 w-12" textClassName="text-[34px] text-[#164f40] max-sm:text-3xl" />
        </button>

        <h1 className="mt-4 break-words text-[34px] font-extrabold leading-tight tracking-normal text-[#151d28] max-sm:text-3xl">Forgot Password?</h1>
        <p className="mt-2 break-words text-base leading-relaxed text-[#4b514f]">
          Password reset by email is not available yet. Contact our support team from the email address on your account and we will help you sign in again.
        </p>

        <a href={`mailto:${SUPPORT_EMAIL}?subject=Password%20reset`} className="mt-6 inline-flex min-h-[68px] w-full min-w-0 items-center justify-center gap-3 rounded-md bg-[#164f40] px-4 text-base font-bold text-white shadow-sm">
          <Mail className="h-6 w-6 shrink-0" aria-hidden="true" />
          <span>Email Support</span>
        </a>

        <button type="button" onClick={() => navigate("/login")} className="mt-4 min-h-[70px] rounded-md border border-brand-700 bg-white px-4 font-bold text-brand-700">
          Back to Sign In
        </button>

        <p className="mt-auto pt-16 text-xs font-semibold leading-snug tracking-wide text-[#7b827e] max-lg:pt-10">
          © 2026 WoodVerse Sri Lanka. Built for sustainable timber craftsmanship.
        </p>
      </div>
    </AuthShell>
  );
}
