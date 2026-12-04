type Props = {
  label: string;
  value: string | number;
  note?: string;
  className?: string;
  children?: React.ReactNode;
};

export default function StatCard({ label, value, note, className, children }: Props) {
  return (
    <article className={className ? `stat-card ${className}` : "stat-card"}>
      <span>{label}</span>
      <strong>{value}</strong>
      {note ? <small>{note}</small> : null}
      {children}
    </article>
  );
}
