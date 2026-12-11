interface Props {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}

/** Телефон: сарлавҳа боло, тугмаҳо дар паҳнои пурра; экрани калон: дар як сатр. */
export function PageHeader({ title, description, actions }: Props) {
  return (
    <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground sm:text-base">{description}</p>}
      </div>
      {actions && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center [&>*]:w-full sm:[&>*]:w-auto">{actions}</div>
      )}
    </header>
  );
}
