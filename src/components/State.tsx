export const Skeleton = ({ className = "" }: { className?: string }) => <div className={`animate-pulse rounded-lg bg-slate-200/80 dark:bg-slate-800 ${className}`} />;
export const Empty = ({ title }: { title: string }) => <div className="glass rounded-lg p-10 text-center text-slate-500">{title}</div>;
export const ErrorState = ({ message }: { message: string }) => <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300">{message}</div>;
