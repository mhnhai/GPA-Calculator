import { Loader2 } from 'lucide-react';

/** Trạng thái đang tải cho cả trang hoặc một khối. */
function Spinner({ className = 'min-h-[50vh]' }) {
  return (
    <div role="status" className={`flex items-center justify-center ${className}`}>
      <Loader2 className="h-6 w-6 animate-spin text-accent-text" aria-hidden="true" />
      <span className="sr-only">Đang tải</span>
    </div>
  );
}

export default Spinner;
