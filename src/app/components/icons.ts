//https://www.telerik.com/design-system/docs/foundation/iconography/icon-list/

// ===================================================================
// FONT ICONS — CSS class strings, used with:
//   <span class="k-font-icon" [ngClass]="icons.dashboard"></span>
// Cheap, no extra imports, but limited to whatever the shipped
// font glyph set contains and can't be recolored per-path.
// ===================================================================
import {} from '@progress/kendo-svg-icons';

export const ICONS = {
  // --- Navigation ---
  dashboard: 'k-i-dashboard',
  home: 'k-i-home',
  menuVertical: 'k-i-more-vertical',
  login: 'k-i-login',
  logout: 'k-i-logout',

  // --- People ---
  user: 'k-i-user',
  userGroup: 'k-i-users',

  // --- Domain / entities ---
  mapMarkerTarget: 'k-i-map-marker-target',
  vehicleAssets: 'k-i-van',
  inspection: 'k-i-file-report',
  calendar: 'k-i-calendar-date',
  notification: 'k-i-bell',
  headset: 'k-i-headset',
  dollar: 'k-i-dollar',
  stickyNote: 'k-i-sticky-note',
  musicNote: 'k-i-music-notes',

  // --- CRUD / actions ---
  plus: 'k-i-plus',
  edit: 'k-i-edit',
  delete: 'k-i-x',
  trash: 'k-i-trash',
  search: 'k-i-search',
  download: 'k-i-download',
  cancel: 'k-i-cancel',
  cog: 'k-i-gear',
  gears: 'k-i-gears',

  // --- Window controls ---
  windowMinimize: 'k-i-window-minimize',
  windowRestore: 'k-i-window-restore',

  // --- Close / dismiss variants ---
  x: 'k-i-x',
  xCircle: 'k-i-x-circle',
  xLogo: 'k-i-x-logo',

  // --- Status / alerts ---
  check: 'k-i-check',
  checkCircle: 'k-i-check-circle',
  clock: 'k-i-clock',
  warningTriangle: 'k-i-warning-triangle',
  warningCircle: 'k-i-warning-circle',
  infoCircle: 'k-i-info-circle',
  questionCircle: 'k-i-question-circle',
  chevronDoubleUp: 'k-i-chevron-double-up',
  pause: 'k-i-pause',
  play: 'k-i-play',
  stop: 'k-i-stop',

  // --- Lists ---
  listUnordered: 'k-i-list-unordered',

  // --- Charts ---
  chartDoughnut: 'k-i-chart-doughnut',
  chartPie: 'k-i-chart-pie',
  chartRadar: 'k-i-chart-radar',
  chartLine: 'k-i-chart-line',
  chartBarStacked: 'k-i-chart-bar-stacked',
  chartColumnStacked: 'k-i-chart-column-stacked',
  chartAreaStacked: 'k-i-chart-area-stacked',
};
