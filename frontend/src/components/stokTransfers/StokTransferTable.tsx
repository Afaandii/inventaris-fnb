import React, { useMemo, useRef, useState, useEffect } from "react";
import DataTable, { type DataTableRef } from "datatables.net-react";
import DT from "datatables.net-dt";
import "datatables.net-dt/css/dataTables.dataTables.css";
import { Eye, Search, Filter, ChevronDown, ArrowRight } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type { StokTransfer } from "@/types/stokTransfer";
import { formatMovementDateTime } from "@/utils/stokMovementHelpers";
import {
  getTransferStatusBadgeClass,
  getTransferStatusLabel,
} from "@/utils/stokTransferHelpers";

// eslint-disable-next-line react-hooks/rules-of-hooks
DataTable.use(DT);

interface StokTransferTableProps {
  transfers: StokTransfer[];
  onDetail: (transfer: StokTransfer) => void;
  onOpenFilter?: () => void;
  activeFilterCount?: number;
}

export const StokTransferTable: React.FC<StokTransferTableProps> = ({
  transfers,
  onDetail,
  onOpenFilter,
  activeFilterCount = 0,
}) => {
  const { t, currentLanguage } = useTranslation();
  const dtRef = useRef<DataTableRef>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [pageSize, setPageSize] = useState(10);
  const [mobilePage, setMobilePage] = useState(1);
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());

  const toggleRow = (id: number) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchQuery(query);
    setMobilePage(1);
    dtRef.current?.dt()?.search(query).draw();
  };

  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const size = Number(e.target.value);
    setPageSize(size);
    setMobilePage(1);
    dtRef.current?.dt()?.page.len(size).draw();
  };

  useEffect(() => {
    if (searchQuery) {
      dtRef.current?.dt()?.search(searchQuery).draw();
    }
  }, [transfers, searchQuery]);

  const columns = useMemo(() => {
    return [
      {
        title: t.stokTransfers.colNo,
        data: null,
        orderable: false,
        width: "48px",
      },
      {
        title: t.stokTransfers.colCode,
        data: "transfer_code",
      },
      {
        title: t.stokTransfers.colDate,
        data: "transfer_date",
      },
      {
        title: t.stokTransfers.colRoute,
        data: (row: StokTransfer) =>
          `${row.WarehousesFrom?.wirehouse_name ?? ""} ${row.WarehousesTo?.wirehouse_name ?? ""}`,
      },
      {
        title: t.stokTransfers.colItemsCount,
        data: (row: StokTransfer) => row.StokTransferItem?.length ?? 0,
      },
      {
        title: t.stokTransfers.colStatus,
        data: "status_transfer",
      },
      {
        title: t.stokTransfers.colCreator,
        data: (row: StokTransfer) => row.CreatedByUsr?.name ?? "",
      },
      {
        title: t.stokTransfers.colActions,
        data: null,
        orderable: false,
        className: "dt-right",
      },
    ];
  }, [t]);

  const slots = useMemo(() => {
    return {
      0: (_data: unknown, row: StokTransfer) => {
        const rowNumber = transfers.indexOf(row) + 1;
        return (
          <span className="font-mono text-xs font-medium text-muted-foreground">
            {rowNumber > 0 ? rowNumber : 1}
          </span>
        );
      },
      1: (_data: unknown, row: StokTransfer) => (
        <span className="font-mono text-xs font-semibold text-foreground">
          {row.transfer_code}
        </span>
      ),
      2: (_data: unknown, row: StokTransfer) => (
        <span className="text-xs text-muted-foreground whitespace-nowrap">
          {formatMovementDateTime(row.transfer_date, currentLanguage)}
        </span>
      ),
      3: (_data: unknown, row: StokTransfer) => {
        const fromName =
          row.WarehousesFrom?.wirehouse_name || `#${row.warehouse_from}`;
        const toName =
          row.WarehousesTo?.wirehouse_name || `#${row.warehouse_to}`;
        return (
          <div className="flex items-center gap-1.5 text-xs text-foreground/90">
            <span className="truncate max-w-[120px]" title={fromName}>
              {fromName}
            </span>
            <ArrowRight className="w-3 h-3 text-muted-foreground shrink-0" />
            <span className="truncate max-w-[120px]" title={toName}>
              {toName}
            </span>
          </div>
        );
      },
      4: (_data: unknown, row: StokTransfer) => (
        <span className="text-xs font-medium text-foreground tabular-nums">
          {row.StokTransferItem?.length ?? 0} {t.stokTransfers.itemsSuffix}
        </span>
      ),
      5: (_data: unknown, row: StokTransfer) => (
        <span
          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${getTransferStatusBadgeClass(
            row.status_transfer,
          )}`}
        >
          {getTransferStatusLabel(row.status_transfer, currentLanguage)}
        </span>
      ),
      6: (_data: unknown, row: StokTransfer) => (
        <span className="text-xs text-muted-foreground">
          {row.CreatedByUsr?.name || `#${row.created_by}`}
        </span>
      ),
      7: (_data: unknown, row: StokTransfer) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => onDetail(row)}
            title={t.stokTransfers.detailTitle}
            className="flex items-center justify-center w-8 h-8 rounded-lg border border-border/70 bg-card hover:bg-accent text-muted-foreground hover:text-foreground transition-all shadow-2xs cursor-pointer"
            aria-label="Detail"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    };
  }, [currentLanguage, onDetail, t, transfers]);

  const options = useMemo(() => {
    return {
      responsive: true,
      pageLength: pageSize,
      order: [[0, "asc"] as [number, "asc"]],
      layout: {
        topStart: null,
        topEnd: null,
        bottomStart: "info",
        bottomEnd: "paging",
      },
      language: {
        info:
          currentLanguage === "id"
            ? "Menampilkan _START_ sampai _END_ dari _TOTAL_ transfer"
            : "Showing _START_ to _END_ of _TOTAL_ transfers",
        infoEmpty:
          currentLanguage === "id"
            ? "Tidak ada data transfer stok"
            : "No stock transfers available",
        infoFiltered:
          currentLanguage === "id"
            ? "(disaring dari _MAX_ total data)"
            : "(filtered from _MAX_ total entries)",
        zeroRecords: t.stokTransfers.emptyTitle,
        emptyTable: t.stokTransfers.emptyDesc,
      },
    };
  }, [currentLanguage, pageSize, t]);

  const mobileFiltered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return transfers;
    return transfers.filter((item) => {
      const code = item.transfer_code?.toLowerCase() ?? "";
      const fromName = item.WarehousesFrom?.wirehouse_name?.toLowerCase() ?? "";
      const toName = item.WarehousesTo?.wirehouse_name?.toLowerCase() ?? "";
      const creator = item.CreatedByUsr?.name?.toLowerCase() ?? "";
      return (
        code.includes(q) ||
        fromName.includes(q) ||
        toName.includes(q) ||
        creator.includes(q)
      );
    });
  }, [searchQuery, transfers]);

  const mobileTotalPages = Math.max(
    1,
    Math.ceil(mobileFiltered.length / pageSize),
  );
  const mobileSlice = useMemo(() => {
    const start = (mobilePage - 1) * pageSize;
    return mobileFiltered.slice(start, start + pageSize);
  }, [mobileFiltered, mobilePage, pageSize]);

  return (
    <div className="rounded-2xl border border-border/70 bg-card/80 backdrop-blur-xs shadow-xs overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 border-b border-border/60">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>{currentLanguage === "id" ? "Tampilkan" : "Show"}</span>
          <select
            value={pageSize}
            onChange={handlePageSizeChange}
            className="h-8 px-2.5 rounded-lg border border-border/70 bg-background text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            {[10, 25, 50, 100].map((len) => (
              <option key={len} value={len}>
                {len}
              </option>
            ))}
          </select>
          <span>{currentLanguage === "id" ? "entri" : "entries"}</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-72">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={handleSearchChange}
              placeholder={t.stokTransfers.searchPlaceholder}
              className="w-full h-9 pl-8 pr-3 rounded-xl border border-border/70 bg-background text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>

          {onOpenFilter && (
            <button
              type="button"
              onClick={onOpenFilter}
              className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                activeFilterCount > 0
                  ? "border-primary/40 bg-primary/10 text-primary"
                  : "border-border/70 bg-background text-foreground hover:bg-muted/60"
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>{t.stokTransfers.filterButton}</span>
              {activeFilterCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold">
                  {activeFilterCount}
                </span>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Desktop DataTable */}
      <div className="hidden md:block p-4 overflow-x-auto">
        <DataTable
          ref={dtRef}
          data={transfers}
          columns={columns}
          options={options}
          slots={slots}
          className="display w-full text-left border-collapse"
        />
      </div>

      {/* Mobile Accordion */}
      <div className="md:hidden divide-y divide-border/50">
        {mobileSlice.length === 0 ? (
          <div className="p-8 text-center space-y-1">
            <p className="text-sm font-semibold text-foreground">
              {t.stokTransfers.emptyTitle}
            </p>
            <p className="text-xs text-muted-foreground">
              {t.stokTransfers.emptyDesc}
            </p>
          </div>
        ) : (
          mobileSlice.map((item) => {
            const isExpanded = expandedRows.has(item.id_stok_transfer);
            const fromName =
              item.WarehousesFrom?.wirehouse_name || `#${item.warehouse_from}`;
            const toName =
              item.WarehousesTo?.wirehouse_name || `#${item.warehouse_to}`;

            return (
              <div key={item.id_stok_transfer} className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => toggleRow(item.id_stok_transfer)}
                    className="flex items-start gap-2 text-left flex-1 cursor-pointer"
                  >
                    <ChevronDown
                      className={`w-4 h-4 mt-0.5 text-muted-foreground transition-transform ${
                        isExpanded ? "rotate-180" : ""
                      }`}
                    />
                    <div>
                      <p className="font-mono text-xs font-semibold text-foreground">
                        {item.transfer_code}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {fromName} → {toName}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getTransferStatusBadgeClass(
                        item.status_transfer,
                      )}`}
                    >
                      {getTransferStatusLabel(
                        item.status_transfer,
                        currentLanguage,
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDetail(item)}
                      className="flex items-center justify-center w-8 h-8 rounded-lg border border-border/70 bg-card text-muted-foreground hover:text-foreground cursor-pointer"
                      aria-label="Detail"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="pl-6 pt-2 grid grid-cols-2 gap-2 text-xs border-t border-border/40">
                    <div>
                      <span className="text-[11px] text-muted-foreground block">
                        {t.stokTransfers.colDate}
                      </span>
                      <span className="text-foreground">
                        {formatMovementDateTime(
                          item.transfer_date,
                          currentLanguage,
                        )}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-muted-foreground block">
                        {t.stokTransfers.colItemsCount}
                      </span>
                      <span className="font-semibold text-foreground">
                        {item.StokTransferItem?.length ?? 0}{" "}
                        {t.stokTransfers.itemsSuffix}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}

        {mobileFiltered.length > 0 && (
          <div className="flex items-center justify-between px-4 py-3 text-xs text-muted-foreground bg-muted/20">
            <span>
              {mobilePage} / {mobileTotalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={mobilePage <= 1}
                onClick={() => setMobilePage((p) => Math.max(1, p - 1))}
                className="px-2.5 py-1 rounded-lg border border-border/70 bg-background disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={mobilePage >= mobileTotalPages}
                onClick={() =>
                  setMobilePage((p) => Math.min(mobileTotalPages, p + 1))
                }
                className="px-2.5 py-1 rounded-lg border border-border/70 bg-background disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
