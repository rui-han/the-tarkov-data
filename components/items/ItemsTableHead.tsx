import SortableTableHead, {
  type SortableColumn,
} from "@/components/common/SortableTableHead";
import type { ItemSortKey, SortOrder } from "@/types/item";

export const ITEM_COLUMNS: SortableColumn<ItemSortKey>[] = [
  { id: "favorite", label: "" },
  { id: "image", label: "" },
  { id: "name", label: "Name", sortKey: "name" },
  { id: "category", label: "Category", sortKey: "category" },
  { id: "weight", label: "Weight", sortKey: "weight", align: "right" },
  {
    id: "lastLowPrice",
    label: "Flea price",
    sortKey: "lastLowPrice",
    align: "right",
  },
  {
    id: "changeLast48hPercent",
    label: "48h change",
    sortKey: "changeLast48hPercent",
    align: "right",
  },
  {
    id: "bestSellPrice",
    label: "Best trader sell",
    sortKey: "bestSellPrice",
    align: "right",
  },
];

export const ITEM_COLUMN_COUNT = ITEM_COLUMNS.length;

interface ItemsTableHeadProps {
  sortKey: ItemSortKey;
  order: SortOrder;
  onSort: (key: ItemSortKey) => void;
}

export default function ItemsTableHead({
  sortKey,
  order,
  onSort,
}: ItemsTableHeadProps) {
  return (
    <SortableTableHead
      columns={ITEM_COLUMNS}
      sortKey={sortKey}
      order={order}
      onSort={onSort}
    />
  );
}
