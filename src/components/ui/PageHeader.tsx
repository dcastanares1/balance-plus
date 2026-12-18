import type { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="ui-page-header">
      <div>
        <h2 className="ui-page-title">{title}</h2>
        {description != null && <p className="ui-page-desc">{description}</p>}
      </div>
      {actions != null && <div className="ui-page-actions">{actions}</div>}
    </div>
  );
}
