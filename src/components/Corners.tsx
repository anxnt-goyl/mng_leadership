export function Corners({ colorClass = '' }: { colorClass?: string }) {
  return (
    <>
      <i className={`rv-c rv-c--tl ${colorClass}`} aria-hidden="true" />
      <i className={`rv-c rv-c--tr ${colorClass}`} aria-hidden="true" />
      <i className={`rv-c rv-c--bl ${colorClass}`} aria-hidden="true" />
      <i className={`rv-c rv-c--br ${colorClass}`} aria-hidden="true" />
    </>
  );
}

