"use client";

export function PrintButton() {
  return (
    <button type="button" className="no-print btn-primary" onClick={() => window.print()}>
      Хэвлэх / PDF хадгалах
    </button>
  );
}
