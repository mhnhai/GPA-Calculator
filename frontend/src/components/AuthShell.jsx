import { GraduationCap } from 'lucide-react';

/** Khung chung cho các trang đăng nhập, đăng ký, quên mật khẩu. */
function AuthShell({ title, description, aside, footer, bottom, children }) {
  return (
    <main className="flex min-h-screen flex-col md:flex-row">
      <div className="board px-4 py-6 md:sticky md:top-0 md:flex md:h-screen md:w-[44%] md:flex-col md:justify-between md:self-start md:overflow-y-auto md:p-10">
        <div className="mx-auto w-full max-w-sm md:mx-0">
          <div className="flex items-center gap-2 text-base font-extrabold [font-stretch:80%]">
            <GraduationCap className="h-5 w-5" aria-hidden="true" />
            GPA Calculator
          </div>
        </div>
        <div className="mx-auto mt-6 w-full max-w-sm md:mx-0">
          <h1 className="figure text-4xl md:text-7xl">{title}</h1>
          <p className="mt-2 text-board-muted md:mt-4 md:text-base">{description}</p>
          {aside}
        </div>
      </div>
      <div className="flex flex-1 flex-col items-center px-4 py-8 md:justify-center">
        <div className="w-full max-w-sm">
          {children}
          {footer && <p className="sheet mt-6 pt-4 text-fg-muted">{footer}</p>}
          {bottom}
        </div>
      </div>
    </main>
  );
}

export default AuthShell;
