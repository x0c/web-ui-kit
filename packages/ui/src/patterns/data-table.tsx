import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type Column,
  type ColumnDef,
  type OnChangeFn,
  type PaginationState,
  type RowSelectionState,
  type SortingState,
  type Table as TanStackTable,
} from '@tanstack/react-table'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Search,
  X,
} from 'lucide-react'
import { useMemo, useState, type MouseEvent, type ReactNode } from 'react'
import { cn } from '../lib/utils'
import { Button } from '../primitives/button'
import { Checkbox } from '../primitives/checkbox'
import { Input } from '../primitives/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../primitives/select'
import { Skeleton } from '../primitives/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../primitives/table'
import { EmptyRow } from './admin-shell'

export type {
  Column,
  ColumnDef,
  OnChangeFn,
  PaginationState,
  RowSelectionState,
  SortingState,
} from '@tanstack/react-table'

export interface SearchInputProps {
  value: string
  onChange: (value: string) => void
  onSubmit?: () => void
  onClear?: () => void
  placeholder?: string
  clearLabel?: string
  className?: string
}

/** Compact toolbar search input (h-8, leading icon, clear button, Enter submit). */
export function SearchInput({
  value,
  onChange,
  onSubmit,
  onClear,
  placeholder = 'Search…',
  clearLabel = 'Clear search',
  className,
}: SearchInputProps) {
  return (
    <div className={cn('relative w-full sm:w-64', className)}>
      <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return
          if (e.key === 'Enter' && onSubmit) {
            e.preventDefault()
            onSubmit()
          } else if (e.key === 'Escape' && value) {
            e.preventDefault()
            onChange('')
            onClear?.()
          }
        }}
        placeholder={placeholder}
        className="h-9 pr-9 pl-8 text-base sm:h-8 sm:pr-8 sm:text-xs"
      />
      {value && (
        <button
          type="button"
          aria-label={clearLabel}
          onClick={() => {
            onChange('')
            onClear?.()
          }}
          className="absolute top-1/2 right-0.5 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-sm text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-foreground sm:right-1 sm:size-6"
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  )
}

export interface FilterSelectOption {
  value: string
  label: ReactNode
}

export interface FilterSelectProps {
  value: string
  onValueChange: (value: string) => void
  options: FilterSelectOption[]
  placeholder?: string
  ariaLabel?: string
  className?: string
}

/** Toolbar-aligned select filter (h-9 on mobile, compact h-8 on desktop, inline-friendly). */
export function FilterSelect({
  value,
  onValueChange,
  options,
  placeholder,
  ariaLabel,
  className,
}: FilterSelectProps) {
  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger
        size="sm"
        aria-label={ariaLabel}
        className={cn(
          'data-[size=sm]:h-9 sm:data-[size=sm]:h-8 w-auto min-w-[96px] flex-1 text-sm sm:flex-none sm:min-w-[124px] sm:max-w-[240px] sm:text-xs',
          className,
        )}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((opt) => (
          <SelectItem key={opt.value} value={opt.value}>
            {opt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export interface FilterBarProps {
  searchValue?: string
  onSearchChange?: (value: string) => void
  onSearchSubmit?: () => void
  onSearchClear?: () => void
  searchPlaceholder?: string
  searchClearLabel?: string
  searchInputClassName?: string
  left?: ReactNode
  right?: ReactNode
  className?: string
}

/** Unified responsive list filter toolbar: full-width search + aligned control row on mobile, single h-8 row on desktop. */
export function FilterBar({
  searchValue,
  onSearchChange,
  onSearchSubmit,
  onSearchClear,
  searchPlaceholder = 'Search…',
  searchClearLabel = 'Clear search',
  searchInputClassName,
  left,
  right,
  className,
}: FilterBarProps) {
  const showSearch = typeof onSearchChange === 'function'
  if (!showSearch && !left && !right) return null

  return (
    <div
      data-slot="filter-bar"
      className={cn(
        'flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2',
        '[&_[data-slot=button]]:h-9 sm:[&_[data-slot=button]]:h-8',
        '[&_[data-slot=input]]:h-9 sm:[&_[data-slot=input]]:h-8 [&_[data-slot=input]]:text-base sm:[&_[data-slot=input]]:text-xs',
        '[&_[data-slot=select-trigger]]:h-9 sm:[&_[data-slot=select-trigger]]:h-8 [&_[data-slot=select-trigger]]:text-sm sm:[&_[data-slot=select-trigger]]:text-xs',
        '[&_[data-slot=segmented-control]]:h-9 sm:[&_[data-slot=segmented-control]]:h-8',
        className,
      )}
    >
      {showSearch && (
        <SearchInput
          value={searchValue ?? ''}
          onChange={onSearchChange}
          onSubmit={onSearchSubmit}
          onClear={onSearchClear}
          placeholder={searchPlaceholder}
          clearLabel={searchClearLabel}
          className={cn('w-full sm:w-64 sm:shrink-0', searchInputClassName)}
        />
      )}
      {(left || right) && (
        <div
          data-slot="filter-bar-controls"
          className="flex min-w-0 flex-wrap items-center justify-between gap-2 sm:contents"
        >
          {left && (
            <div
              data-slot="filter-bar-left"
              className="flex min-w-0 flex-1 flex-wrap items-center gap-2 sm:contents"
            >
              {left}
            </div>
          )}
          {right && (
            <div
              data-slot="filter-bar-right"
              className="ml-auto flex shrink-0 flex-wrap items-center gap-2"
            >
              {right}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export type DataTableToolbarProps = FilterBarProps

export function DataTableToolbar({ className, ...props }: DataTableToolbarProps) {
  return <FilterBar {...props} className={cn('border-b border-border px-4 py-3 sm:px-5', className)} />
}

export interface DataTableColumnHeaderProps<TData, TValue> {
  column: Column<TData, TValue>
  title: ReactNode
  className?: string
}

/** Sortable column header button with direction indicator matching Flat Monochrome tables. */
export function DataTableColumnHeader<TData, TValue>({
  column,
  title,
  className,
}: DataTableColumnHeaderProps<TData, TValue>) {
  if (!column.getCanSort()) {
    return <span className={className}>{title}</span>
  }
  const sorted = column.getIsSorted()
  return (
    <button
      type="button"
      onClick={column.getToggleSortingHandler()}
      className={cn(
        '-ml-1.5 inline-flex h-9 cursor-pointer items-center gap-1 rounded-sm px-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-foreground sm:h-7',
        sorted && 'text-foreground',
        className,
      )}
    >
      <span>{title}</span>
      {sorted === 'asc' ? (
        <ArrowUp className="size-3.5 shrink-0" aria-hidden="true" />
      ) : sorted === 'desc' ? (
        <ArrowDown className="size-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <ArrowUpDown className="size-3.5 shrink-0 opacity-50" aria-hidden="true" />
      )}
    </button>
  )
}

export interface DataTablePaginationLabels {
  emptyResults?: string
  showing?: (start: number, end: number, total: number) => string
  rowsPerPage?: string
  pageOf?: (page: number, pageCount: number) => string
  firstPage?: string
  previousPage?: string
  nextPage?: string
  lastPage?: string
}

export interface DataTableCursorPagination {
  hasNextPage: boolean
  hasPreviousPage: boolean
  onNext: () => void
  onPrevious: () => void
  pageLabel?: ReactNode
  summaryLabel?: ReactNode
  previousLabel?: string
  nextLabel?: string
}

export interface DataTablePaginationProps<TData> {
  table: TanStackTable<TData>
  totalRows: number
  loading?: boolean
  pageSizeOptions?: number[]
  labels?: DataTablePaginationLabels
}

export function DataTablePagination<TData>({
  table,
  totalRows,
  loading = false,
  pageSizeOptions = [10, 20, 50, 100],
  labels,
}: DataTablePaginationProps<TData>) {
  const { pageIndex, pageSize } = table.getState().pagination
  const pageCount = Math.max(1, table.getPageCount())
  const start = totalRows === 0 ? 0 : pageIndex * pageSize + 1
  const end = Math.min(totalRows, (pageIndex + 1) * pageSize)

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-2.5 text-xs text-muted-foreground sm:px-5">
      <div className="whitespace-nowrap tabular">
        {loading ? (
          <Skeleton className="h-3.5 w-24" />
        ) : totalRows === 0 ? (
          (labels?.emptyResults ?? '0 results')
        ) : labels?.showing ? (
          labels.showing(start, end, totalRows)
        ) : (
          `Showing ${start}–${end} of ${totalRows}`
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        <div className="flex items-center gap-2">
          <span className="hidden sm:inline">{labels?.rowsPerPage ?? 'Rows'}</span>
          <Select
            value={String(pageSize)}
            onValueChange={(v) => {
              const nextSize = Number(v)
              table.setPagination({ pageIndex: 0, pageSize: nextSize })
            }}
          >
            <SelectTrigger size="sm" aria-label={labels?.rowsPerPage ?? 'Rows per page'} className="data-[size=sm]:h-9 sm:data-[size=sm]:h-7 w-[76px] text-xs tabular">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {pageSizeOptions.map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {n}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <span className="whitespace-nowrap tabular">
          {labels?.pageOf ? labels.pageOf(pageIndex + 1, pageCount) : `Page ${pageIndex + 1} of ${pageCount}`}
        </span>
        <div className="flex items-center gap-1.5 sm:gap-1">
          <Button
            type="button"
            variant="outline"
            size="icon-xs"
            onClick={() => table.setPageIndex(0)}
            disabled={!table.getCanPreviousPage()}
            aria-label={labels?.firstPage ?? 'First page'}
            className="hidden sm:inline-flex"
          >
            <ChevronsLeft />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-xs"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            aria-label={labels?.previousPage ?? 'Previous page'}
            className="size-9 sm:size-6"
          >
            <ChevronLeft className="size-4 sm:size-3" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-xs"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            aria-label={labels?.nextPage ?? 'Next page'}
            className="size-9 sm:size-6"
          >
            <ChevronRight className="size-4 sm:size-3" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-xs"
            onClick={() => table.setPageIndex(pageCount - 1)}
            disabled={!table.getCanNextPage()}
            aria-label={labels?.lastPage ?? 'Last page'}
            className="hidden sm:inline-flex"
          >
            <ChevronsRight />
          </Button>
        </div>
      </div>
    </div>
  )
}

export interface DataTableProps<TData> {
  columns: ColumnDef<TData, unknown>[]
  data: TData[]
  getRowId?: (row: TData, index: number) => string
  loading?: boolean
  emptyLabel?: string
  emptyIcon?: ReactNode
  // Client or server pagination
  manualPagination?: boolean
  rowCount?: number
  pagination?: PaginationState
  onPaginationChange?: OnChangeFn<PaginationState>
  initialPageSize?: number
  pageSizeOptions?: number[]
  /** Optional cursor-based pagination footer for streams/logs where exact totalRows is unavailable. */
  cursorPagination?: DataTableCursorPagination
  // Search
  searchable?: boolean
  manualFiltering?: boolean
  searchValue?: string
  onSearchChange?: (value: string) => void
  onSearchSubmit?: () => void
  onSearchClear?: () => void
  searchPlaceholder?: string
  searchClearLabel?: string
  searchInputClassName?: string
  // Sorting
  manualSorting?: boolean
  sorting?: SortingState
  onSortingChange?: OnChangeFn<SortingState>
  // Row selection & bulk actions
  enableRowSelection?: boolean
  rowSelection?: RowSelectionState
  onRowSelectionChange?: OnChangeFn<RowSelectionState>
  selectAllLabel?: string
  selectRowLabel?: string
  selectedCountLabel?: (count: number) => string
  clearSelectionLabel?: string
  bulkActions?: (selectedRows: TData[], clearSelection: () => void) => ReactNode
  // Slots & behavior
  paginationLabels?: DataTablePaginationLabels
  skeletonRows?: number
  toolbarLeft?: ReactNode
  toolbarRight?: ReactNode
  onRowClick?: (row: TData) => void
  className?: string
  tableClassName?: string
  /** Locks HTML table column widths (`table-fixed`) so dynamic cell state changes never shift sibling columns. */
  fixedLayout?: boolean
}

interface DataTableColumnMeta {
  className?: string
  headerClassName?: string
  cellClassName?: string
}

const CELL_SKELETON_WIDTHS = ['w-24', 'w-32', 'w-20', 'w-16', 'w-28', 'w-14'] as const
const INTERACTIVE_SELECTOR = 'a, button, input, select, textarea, label, [role="button"], [role="menuitem"], [role="checkbox"], [data-row-click-ignore]'

function isInteractiveEventTarget(target: EventTarget | null, currentTarget: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false
  const interactive = target.closest(INTERACTIVE_SELECTOR)
  return Boolean(interactive && interactive !== currentTarget)
}

function createSelectColumn<TData>(
  selectAllLabel: string,
  selectRowLabel: string,
): ColumnDef<TData, unknown> {
  return {
    id: '__x0c_select__',
    enableSorting: false,
    enableHiding: false,
    meta: { className: 'w-10' },
    header: ({ table }) => (
      <Checkbox
        checked={
          table.getIsAllPageRowsSelected()
            ? true
            : table.getIsSomePageRowsSelected()
              ? 'indeterminate'
              : false
        }
        onCheckedChange={(checked) => table.toggleAllPageRowsSelected(Boolean(checked))}
        aria-label={selectAllLabel}
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        disabled={!row.getCanSelect()}
        onCheckedChange={(checked) => row.toggleSelected(Boolean(checked))}
        aria-label={selectRowLabel}
      />
    ),
  }
}

/**
 * Reusable Flat Monochrome DataTable backed by @tanstack/react-table.
 * Supports client/server pagination, cursor pagination, sorting headers, row selection, and bulk actions.
 */
export function DataTable<TData>({
  columns,
  data,
  getRowId,
  loading = false,
  emptyLabel = 'No matching records.',
  emptyIcon,
  manualPagination = false,
  rowCount,
  pagination: controlledPagination,
  onPaginationChange,
  initialPageSize = 20,
  pageSizeOptions = [10, 20, 50, 100],
  cursorPagination,
  searchable = true,
  manualFiltering = false,
  searchValue: controlledSearch,
  onSearchChange,
  onSearchSubmit,
  onSearchClear,
  searchPlaceholder = 'Search…',
  searchClearLabel = 'Clear search',
  searchInputClassName,
  manualSorting = false,
  sorting: controlledSorting,
  onSortingChange,
  enableRowSelection = false,
  rowSelection: controlledRowSelection,
  onRowSelectionChange,
  selectAllLabel = 'Select all rows',
  selectRowLabel = 'Select row',
  selectedCountLabel = (count) => `${count} selected`,
  clearSelectionLabel = 'Clear',
  bulkActions,
  paginationLabels,
  skeletonRows = 5,
  toolbarLeft,
  toolbarRight,
  onRowClick,
  className,
  tableClassName,
  fixedLayout = false,
}: DataTableProps<TData>) {
  'use no memo'
  const [internalPagination, setInternalPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: initialPageSize,
  })
  const [internalSearch, setInternalSearch] = useState('')
  const [internalSorting, setInternalSorting] = useState<SortingState>([])
  const [internalRowSelection, setInternalRowSelection] = useState<RowSelectionState>({})

  const pagination = controlledPagination ?? internalPagination
  const setPagination = onPaginationChange ?? setInternalPagination
  const search = controlledSearch ?? internalSearch
  const setSearch = onSearchChange ?? ((next: string) => {
    setInternalSearch(next)
    setPagination((prev) => ({ ...prev, pageIndex: 0 }))
  })
  const sorting = controlledSorting ?? internalSorting
  const setSorting = onSortingChange ?? setInternalSorting
  const rowSelection = controlledRowSelection ?? internalRowSelection
  const setRowSelection = onRowSelectionChange ?? setInternalRowSelection

  const effectiveColumns = useMemo<ColumnDef<TData, unknown>[]>(() => {
    if (!enableRowSelection) return columns
    return [createSelectColumn<TData>(selectAllLabel, selectRowLabel), ...columns]
  }, [columns, enableRowSelection, selectAllLabel, selectRowLabel])

  const totalServer = rowCount ?? data.length
  const skipClientFilter = manualPagination || manualFiltering || Boolean(cursorPagination)
  const useManualPagination = manualPagination || Boolean(cursorPagination)
  const pageCount = useManualPagination
    ? Math.max(1, Math.ceil(totalServer / Math.max(1, pagination.pageSize)))
    : undefined

  // TanStack Table v8's instance API is intentionally non-memoizable; DataTable keeps it internal with 'use no memo'.
  // oxlint-disable-next-line react/incompatible-library
  const table = useReactTable({
    data,
    columns: effectiveColumns,
    getRowId,
    enableRowSelection,
    state: {
      pagination,
      sorting,
      ...(enableRowSelection ? { rowSelection } : {}),
      ...(skipClientFilter ? {} : { globalFilter: search }),
    },
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    ...(enableRowSelection ? { onRowSelectionChange: setRowSelection } : {}),
    ...(skipClientFilter ? {} : { onGlobalFilterChange: setSearch }),
    getCoreRowModel: getCoreRowModel(),
    ...(useManualPagination
      ? { manualPagination: true, pageCount, rowCount: totalServer }
      : skipClientFilter
        ? { getPaginationRowModel: getPaginationRowModel() }
        : { getPaginationRowModel: getPaginationRowModel(), getFilteredRowModel: getFilteredRowModel() }),
    ...(manualSorting ? { manualSorting: true } : { getSortedRowModel: getSortedRowModel() }),
  })

  const resolvedTotal = useManualPagination ? totalServer : table.getFilteredRowModel().rows.length
  const rows = table.getRowModel().rows
  const selectedRows = enableRowSelection ? table.getSelectedRowModel().rows.map((r) => r.original) : []
  const clearSelection = () => table.resetRowSelection()

  const handleRowClick = (e: MouseEvent<HTMLTableRowElement>, original: TData) => {
    if (!onRowClick || isInteractiveEventTarget(e.target, e.currentTarget)) return
    const sel = typeof window !== 'undefined' ? window.getSelection() : null
    if (sel && !sel.isCollapsed && sel.toString().trim().length > 0) return
    onRowClick(original)
  }

  return (
    <div className={cn('overflow-hidden rounded-lg border border-border bg-card', className)}>
      <DataTableToolbar
        searchValue={searchable ? search : undefined}
        onSearchChange={searchable ? setSearch : undefined}
        onSearchSubmit={onSearchSubmit}
        onSearchClear={onSearchClear}
        searchPlaceholder={searchPlaceholder}
        searchClearLabel={searchClearLabel}
        searchInputClassName={searchInputClassName}
        left={toolbarLeft}
        right={toolbarRight}
      />

      {enableRowSelection && selectedRows.length > 0 && (
        <div
          data-slot="data-table-bulk-bar"
          className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/60 px-4 py-2 text-xs sm:px-5"
        >
          <div className="flex items-center gap-2.5">
            <span className="font-medium text-foreground tabular">
              {selectedCountLabel(selectedRows.length)}
            </span>
            <Button type="button" variant="ghost" size="xs" onClick={clearSelection}>
              {clearSelectionLabel}
            </Button>
          </div>
          {bulkActions && (
            <div className="flex flex-wrap items-center gap-1.5">
              {bulkActions(selectedRows, clearSelection)}
            </div>
          )}
        </div>
      )}

      <Table className={cn(fixedLayout && 'table-fixed', tableClassName)}>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => {
                const sorted = header.column.getIsSorted()
                const meta = header.column.columnDef.meta as DataTableColumnMeta | undefined
                const ariaSort =
                  sorted === 'asc'
                    ? 'ascending'
                    : sorted === 'desc'
                      ? 'descending'
                      : header.column.getCanSort()
                        ? 'none'
                        : undefined
                return (
                  <TableHead key={header.id} aria-sort={ariaSort} className={cn(meta?.className, meta?.headerClassName)}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                )
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody
          aria-busy={loading || undefined}
          className={cn(loading && rows.length > 0 && 'opacity-60 transition-opacity duration-150')}
        >
          {loading && rows.length === 0 ? (
            Array.from({ length: skeletonRows }).map((_, idx) => (
              <TableRow key={`sk-${idx}`} aria-hidden="true" className="hover:bg-transparent">
                {table.getVisibleLeafColumns().map((col, colIdx) => {
                  const meta = col.columnDef.meta as DataTableColumnMeta | undefined
                  return (
                    <TableCell key={col.id} className={cn(meta?.className, meta?.cellClassName)}>
                      <Skeleton
                        className={cn(
                          'h-4 max-w-full',
                          CELL_SKELETON_WIDTHS[(idx + colIdx) % CELL_SKELETON_WIDTHS.length],
                        )}
                      />
                    </TableCell>
                  )
                })}
              </TableRow>
            ))
          ) : rows.length > 0 ? (
            rows.map((row) => (
              <TableRow
                key={row.id}
                data-state={row.getIsSelected() ? 'selected' : undefined}
                tabIndex={onRowClick ? 0 : undefined}
                onClick={onRowClick ? (e) => handleRowClick(e, row.original) : undefined}
                onKeyDown={
                  onRowClick
                    ? (e) => {
                        if (e.target !== e.currentTarget) return
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          onRowClick(row.original)
                        }
                      }
                    : undefined
                }
                className={cn(
                  onRowClick &&
                    'cursor-pointer focus-visible:bg-muted/70 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground',
                )}
              >
                {row.getVisibleCells().map((cell) => {
                  const meta = cell.column.columnDef.meta as DataTableColumnMeta | undefined
                  return (
                    <TableCell key={cell.id} className={cn(meta?.className, meta?.cellClassName)}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  )
                })}
              </TableRow>
            ))
          ) : (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={Math.max(1, table.getVisibleLeafColumns().length)} className="p-0">
                <EmptyRow icon={emptyIcon}>{emptyLabel}</EmptyRow>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      {cursorPagination ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-2.5 text-xs text-muted-foreground sm:px-5">
          <div className="whitespace-nowrap tabular">
            {loading && rows.length === 0 ? (
              <Skeleton className="h-3.5 w-24" />
            ) : (
              (cursorPagination.summaryLabel ?? `${rows.length} items`)
            )}
          </div>
          <div className="flex items-center gap-2">
            {cursorPagination.pageLabel && (
              <span className="whitespace-nowrap tabular">{cursorPagination.pageLabel}</span>
            )}
            <Button
              type="button"
              variant="outline"
              size="xs"
              disabled={loading || !cursorPagination.hasPreviousPage}
              onClick={cursorPagination.onPrevious}
              className="h-9 px-3 sm:h-6 sm:px-2"
            >
              <ChevronLeft className="size-3.5" />
              {cursorPagination.previousLabel ?? paginationLabels?.previousPage ?? 'Previous'}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="xs"
              disabled={loading || !cursorPagination.hasNextPage}
              onClick={cursorPagination.onNext}
              className="h-9 px-3 sm:h-6 sm:px-2"
            >
              {cursorPagination.nextLabel ?? paginationLabels?.nextPage ?? 'Next'}
              <ChevronRight className="size-3.5" />
            </Button>
          </div>
        </div>
      ) : (
        <DataTablePagination
          table={table}
          totalRows={resolvedTotal}
          loading={loading && rows.length === 0}
          pageSizeOptions={pageSizeOptions}
          labels={paginationLabels}
        />
      )}
    </div>
  )
}
