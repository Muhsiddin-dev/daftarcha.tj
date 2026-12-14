// template дар ҳар гузариш аз нав сохта мешавад → ҳаракати мулоими саҳифа
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-in">{children}</div>;
}
