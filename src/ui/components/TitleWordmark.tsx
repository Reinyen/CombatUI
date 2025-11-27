// src/ui/components/TitleWordmark.tsx
export function TitleWordmark() {
  return (
    <div className="tfd-title" aria-label="The Final Descent title">
      <span className="tfd-title__crackle" aria-hidden="true" />
      <h1 className="tfd-title__text">
        <span className="tfd-title__line">THE FINAL</span>
        <span className="tfd-title__line">DESCENT</span>
      </h1>
    </div>
  );
}
