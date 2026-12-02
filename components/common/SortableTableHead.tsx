import { TableCell, TableHead, TableRow, TableSortLabel } from "@mui/material";
import type { SortOrder } from "@/types/item";

export interface SortableColumn<K extends string> {
  id: string;
  label: string;
  /** set for columns that can be sorted */
  sortKey?: K;
  align?: "left" | "center" | "right";
}

interface SortableTableHeadProps<K extends string> {
  columns: ReadonlyArray<SortableColumn<K>>;
  sortKey: K;
  order: SortOrder;
  onSort: (key: K) => void;
}

export default function SortableTableHead<K extends string>({
  columns,
  sortKey,
  order,
  onSort,
}: SortableTableHeadProps<K>) {
  return (
    <TableHead>
      <TableRow>
        {columns.map((column) => {
          const key = column.sortKey;
          const sorted = key !== undefined && key === sortKey;

          return (
            <TableCell
              key={column.id}
              align={column.align}
              sortDirection={sorted ? order : false}
            >
              {key !== undefined ? (
                <TableSortLabel
                  active={sorted}
                  direction={sorted ? order : "asc"}
                  onClick={() => onSort(key)}
                >
                  {column.label}
                </TableSortLabel>
              ) : (
                column.label
              )}
            </TableCell>
          );
        })}
      </TableRow>
    </TableHead>
  );
}
