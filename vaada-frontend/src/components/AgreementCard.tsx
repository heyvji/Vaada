
import type { ReactNode } from "react";

interface Props {
  title: string;
  missing?: boolean;
  children: ReactNode;
}

function AgreementCard({ title, missing, children }: Props) {
  return (
    <div className={`agreement-field ${missing ? "field-missing" : ""}`}>
      <div className="field-heading">
        <span>{title}</span>
        {missing && <span className="missing-label">Needs attention</span>}
      </div>

      {children}
    </div>
  );
}

export default AgreementCard;
