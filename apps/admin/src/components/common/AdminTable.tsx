import React, { ReactNode } from "react";

/**
 * Simple wrapper that applies the project's dark‑theme table styles.
 *
 * Usage:
 * ```tsx
 * <AdminTable>
 *   <thead>…</thead>
 *   <tbody>…</tbody>
 * </AdminTable>
 * ```
 */
export const AdminTable = ({ children }: { children: ReactNode }) => {
  return (
    <table className="w-full text-left text-sm border-collapse">
      {children}
    </table>
  );
};
