import { Component, computed, input, model, output, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ButtonsModule } from '@progress/kendo-angular-buttons';
import { IconModule } from '@progress/kendo-angular-icons';
import { DropDownsModule } from '@progress/kendo-angular-dropdowns';
import { ActionMenu } from '../../action-menu/action-menu';
import { C_DisplayField, C_SmartTableButton, C_SmartTableMenuItem } from '../smart-table.model';

type SortDir = 'asc' | 'desc';
interface SortState {
  field: string;
  dir: SortDir;
}

@Component({
  selector: 'app-smart-table-default',
  imports: [ButtonsModule, IconModule, DropDownsModule, ActionMenu, NgTemplateOutlet],
  templateUrl: './smart-table-default.html',
  styleUrl: './smart-table-default.css',
})
export class SmartTableDefault {
  /**
   * Top Bar
   */
  _TableTitle = input<string>('100%');
  _TableWidth = input<string>('');
  _ButtonsList = input<C_SmartTableButton[]>([]);
  _CanShowBatchCheckbox = input<boolean>(true);
  _CanShowMoreAction = input<boolean>(true);
  _MoreActionClass = input<string>('');

  /**
   * Show Data Amount List for Pagination
   */
  _CanShowDataAmount = input<boolean>(true);
  _ShowDataAmountList: string[] = ['10', '20', '50', '100'];
  _SelectedDataAmount = model<string>('10');

  /**
   * Table Content
   * _FilteredBy = SOURCE data (from parent)
   * _DisplayData = column definitions
   * _FilteredDataChange = emits the filtered + sorted rows (all pages) when the user sorts or filters
   */
  _CanFilter = input<boolean>(true);
  _FilteredBy = input<any[]>([]);
  _DisplayData = input<C_DisplayField[]>([]);
  _FilteredDataChange = output<any[]>();

  _Sort = signal<SortState[]>([]);
  _ColumnFilters = signal<Record<string, string>>({});
  _Page = signal(1);

  // Source data -> filtered -> sorted
  _Processed = computed(() => {
    let rows = [...this._FilteredBy()];

    const active = Object.entries(this._ColumnFilters()).filter(([, term]) => term.trim() !== '');
    if (active.length > 0) {
      rows = rows.filter((row) =>
        active.every(([field, term]) =>
          String(this.getValue(row, field) ?? '')
            .toLowerCase()
            .includes(term.trim().toLowerCase()),
        ),
      );
    }

    const sorts = this._Sort();
    if (sorts.length > 0) {
      rows.sort((a, b) => {
        for (const s of sorts) {
          const result = this.compare(this.getValue(a, s.field), this.getValue(b, s.field), s.dir);
          if (result !== 0) return result;
        }
        return 0;
      });
    }
    return rows;
  });

  // Paging
  _PageSize = computed(() => Math.max(1, Number(this._SelectedDataAmount()) || 10));
  _TotalPages = computed(() => Math.max(1, Math.ceil(this._Processed().length / this._PageSize())));
  // clamped, so changing the page size or filtering can never leave you on a missing page
  _CurrentPage = computed(() => Math.min(this._Page(), this._TotalPages()));
  _PageRows = computed(() => {
    const start = (this._CurrentPage() - 1) * this._PageSize();
    return this._Processed().slice(start, start + this._PageSize());
  });
  _RangeFrom = computed(() =>
    this._Processed().length === 0 ? 0 : (this._CurrentPage() - 1) * this._PageSize() + 1,
  );
  _RangeTo = computed(() =>
    Math.min(this._CurrentPage() * this._PageSize(), this._Processed().length),
  );
  _PageButtons = computed(() => {
    const total = this._TotalPages();
    const start = Math.max(1, Math.min(this._CurrentPage() - 2, total - 4));
    const end = Math.min(total, start + 4);
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  });

  _ColumnCount = computed(
    () =>
      this._DisplayData().length +
      (this._CanShowBatchCheckbox() ? 1 : 0) +
      (this._CanShowMoreAction() ? 1 : 0),
  );

  // Sorting: click cycles ascending -> descending -> off, and several columns can be active
  toggleSort(field: string): void {
    const current = this._Sort();
    const existing = current.find((s) => s.field === field);

    if (!existing) {
      this._Sort.set([...current, { field, dir: 'asc' }]);
    } else if (existing.dir === 'asc') {
      this._Sort.set(current.map((s) => (s.field === field ? { ...s, dir: 'desc' } : s)));
    } else {
      this._Sort.set(current.filter((s) => s.field !== field));
    }
    this.afterSortOrFilter();
  }

  sortDir(field: string): SortDir | null {
    return this._Sort().find((s) => s.field === field)?.dir ?? null;
  }

  sortIndex(field: string): number {
    return this._Sort().findIndex((s) => s.field === field);
  }

  ariaSort(field: string): string | null {
    if (!field) return null;
    const dir = this.sortDir(field);
    return dir === 'asc' ? 'ascending' : dir === 'desc' ? 'descending' : 'none';
  }

  // Filtering ("contains", case-insensitive, per column)
  setFilter(field: string, value: string): void {
    this._ColumnFilters.update((filters) => ({ ...filters, [field]: value }));
    this.afterSortOrFilter();
  }

  filterValue(field: string): string {
    return this._ColumnFilters()[field] ?? '';
  }

  goToPage(page: number): void {
    this._Page.set(Math.min(Math.max(1, page), this._TotalPages()));
  }

  private afterSortOrFilter(): void {
    this._Page.set(1);
    this._FilteredDataChange.emit(this._Processed());
  }

  // Supports nested fields like "owner.name"
  getValue(row: any, field?: string): any {
    if (!field) return undefined;
    return field.split('.').reduce((value, key) => value?.[key], row);
  }

  // Empty values always sort last, whichever direction is active
  private compare(a: unknown, b: unknown, dir: SortDir): number {
    const aEmpty = a == null || a === '';
    const bEmpty = b == null || b === '';
    if (aEmpty || bEmpty) return aEmpty === bEmpty ? 0 : aEmpty ? 1 : -1;

    let result: number;
    if (typeof a === 'number' && typeof b === 'number') {
      result = a - b;
    } else if (a instanceof Date && b instanceof Date) {
      result = a.getTime() - b.getTime();
    } else {
      result = String(a).localeCompare(String(b), undefined, {
        numeric: true,
        sensitivity: 'base',
      });
    }
    return dir === 'asc' ? result : -result;
  }

  // Menu
  _MenuItems = input<C_SmartTableMenuItem[]>([]);
  _OpenMenu = output<{ event: MouseEvent; dataItem: any }>();

  menuVisible = signal(false);
  selectedItemForMenu = signal<any>(null);
  menuPosition = signal<{ x: number; y: number } | null>(null);

  openMenu(event: MouseEvent, dataItem: any) {
    event.stopPropagation();
    this.selectedItemForMenu.set(dataItem);
    this.menuPosition.set({ x: event.clientX, y: event.clientY });
    this.menuVisible.set(true);
    this._OpenMenu.emit({ event, dataItem });
  }

  closeMenu() {
    this.menuVisible.set(false);
  }

  /**
   * Bulk Actions
   */
  _SelectedIds = model<string[]>([]);

  _AllSelected = computed(
    () =>
      this._FilteredBy().length > 0 && this._SelectedIds().length === this._FilteredBy().length,
  );

  toggleSelect(userId: string, checked: boolean) {
    if (checked) {
      if (!this._SelectedIds().includes(userId)) {
        this._SelectedIds.set([...this._SelectedIds(), userId]);
      }
    } else {
      this._SelectedIds.set(this._SelectedIds().filter((id) => id !== userId));
    }
  }

  toggleSelectAll(checked: boolean) {
    if (checked) {
      this._SelectedIds.set(
        this._FilteredBy()
          .map((u) => u.id)
          .filter(Boolean),
      );
    } else {
      this._SelectedIds.set([]);
    }
  }

  isSelected(userId: string) {
    return this._SelectedIds().includes(userId);
  }
}