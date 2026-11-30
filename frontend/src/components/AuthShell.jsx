import { GraduationCap } from 'lucide-react';

/** Khung chung cho các trang đăng nhập, đăng ký, quên mật khẩu. */
function AuthShell({ title, description, footer, children }) {
  return (
    <main className="flex min-h-screen flex-col items-center px-4 py-8 sm:justify-center">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex items-center gap-2 font-semibold">
          <GraduationCap className="h-5 w-5 text-accent-text" aria-hidden="true" />
          GPA Calculator
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-1.5 text-fg-muted">{description}</p>
        <div className="panel mt-5 p-5">{children}</div>
        {footer && <p className="mt-4 text-center text-fg-muted">{footer}</p>}
      </div>
    </main>
  );
}

export default AuthShell;
