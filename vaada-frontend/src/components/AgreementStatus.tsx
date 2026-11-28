
interface Props {
  missingCount: number;
}

function AgreementStatus({ missingCount }: Props) {
  if (missingCount === 0) {
    return (
      <div className="agreement-status complete">
        <span>✓</span>
        All essential details are filled in
      </div>
    );
  }

  return (
    <div className="agreement-status incomplete">
      <span>!</span>
      {missingCount} detail{missingCount > 1 ? "s" : ""} need attention
    </div>
  );
}

export default AgreementStatus;
