/** Dải navy chiếm hết bề ngang, nối liền thanh trên, chứa số chính của trang. */
export function Board({ children, className = '', ...props }) {
  return (
    <section className="board" {...props}>
      <div className={`mx-auto max-w-5xl px-4 pb-8 pt-4 md:pb-10 md:pt-6 ${className}`}>
        {children}
      </div>
    </section>
  );
}

/** Phần thân trang bên dưới dải navy. */
export function PageBody({ children, className = '' }) {
  return <div className={`mx-auto max-w-5xl px-4 pt-6 md:pt-8 ${className}`}>{children}</div>;
}

/** Một số phụ trên dải navy, đặt trong <dl>. */
export function BoardStat({ label, children }) {
  return (
    <div>
      <dt className="text-board-muted">{label}</dt>
      <dd className="figure mt-1 text-3xl sm:text-4xl">{children}</dd>
    </div>
  );
}
