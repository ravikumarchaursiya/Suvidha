import { LanguageSwitcherComponent } from '../../shared/components/language-switcher';
import { TranslatePipe } from '../../core/config/locale';
import { MatMenuModule } from '@angular/material/menu';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';
import {
  FilterState,
  SmoothFilterBarComponent,
} from '../../shared/components/smooth-filter-bar/smooth-filter-bar.component';

type ReportType = 'operational' | 'dashboard' | 'expense' | 'auditor';

interface ReportRow {
  id: string;
  title: string;
  centre: string;
  region: string;
  date: string;
  metric: string;
  status: 'Verified' | 'Pending';
}

interface ReportPreset {
  heading: string;
  subtitle: string;
  metricHeader: string;
  filePrefix: string;
  rows: ReportRow[];
}

const REPORT_PRESETS: Record<ReportType, ReportPreset> = {
  operational: {
    heading: 'Operational Reports',
    subtitle: 'Filter centre performance summaries and export to CSV or PDF',
    metricHeader: 'Attendance',
    filePrefix: 'Suvidha-reports',
    rows: [
      {
        id: 'RPT-201',
        title: 'Monthly Attendance Summary',
        centre: 'Mumbai Central Hub',
        region: 'West',
        date: '2026-12-01',
        metric: '92%',
        status: 'Verified',
      },
      {
        id: 'RPT-202',
        title: 'Centre Utilization Audit',
        centre: 'Pune East Kendra',
        region: 'West',
        date: '2026-12-05',
        metric: '87%',
        status: 'Verified',
      },
      {
        id: 'RPT-203',
        title: 'Weekly Operations Log',
        centre: 'Delhi NCR Dwarka',
        region: 'North',
        date: '2026-12-10',
        metric: '90%',
        status: 'Pending',
      },
      {
        id: 'RPT-204',
        title: 'Safety & Hygiene Checklist',
        centre: 'Chennai Adyar Centre',
        region: 'South',
        date: '2026-12-12',
        metric: '79%',
        status: 'Pending',
      },
    ],
  },
  dashboard: {
    heading: 'Dashboard Report',
    subtitle: 'Executive KPI snapshots and cross-centre performance metrics',
    metricHeader: 'KPI Score',
    filePrefix: 'Suvidha-dashboard-report',
    rows: [
      {
        id: 'DSH-101',
        title: 'West Zone KPI Digest',
        centre: 'Mumbai Central Hub',
        region: 'West',
        date: '2026-12-15',
        metric: '94 / 100',
        status: 'Verified',
      },
      {
        id: 'DSH-102',
        title: 'North Zone Utilization Snapshot',
        centre: 'Delhi NCR Dwarka',
        region: 'North',
        date: '2026-12-14',
        metric: '89 / 100',
        status: 'Verified',
      },
      {
        id: 'DSH-103',
        title: 'South Zone Footfall Summary',
        centre: 'Chennai Adyar Centre',
        region: 'South',
        date: '2026-12-13',
        metric: '84 / 100',
        status: 'Pending',
      },
    ],
  },
  expense: {
    heading: 'Expense Report',
    subtitle: 'Track centre operational expenses, supplies, and reimbursements',
    metricHeader: 'Amount',
    filePrefix: 'Suvidha-expense-report',
    rows: [
      {
        id: 'EXP-301',
        title: 'Hygiene Supplies & Consumables',
        centre: 'Mumbai Central Hub',
        region: 'West',
        date: '2026-12-11',
        metric: '₹42,500',
        status: 'Verified',
      },
      {
        id: 'EXP-302',
        title: 'Utility & Maintenance Bill',
        centre: 'Pune East Kendra',
        region: 'West',
        date: '2026-12-09',
        metric: '₹18,200',
        status: 'Verified',
      },
      {
        id: 'EXP-303',
        title: 'Staff Shift Allowances',
        centre: 'Delhi NCR Dwarka',
        region: 'North',
        date: '2026-12-08',
        metric: '₹27,800',
        status: 'Pending',
      },
    ],
  },
  auditor: {
    heading: 'Auditor Report',
    subtitle: 'Compliance inspections, audit trails, and verification status',
    metricHeader: 'Compliance',
    filePrefix: 'Suvidha-auditor-report',
    rows: [
      {
        id: 'AUD-401',
        title: 'Q4 Hygiene & Safety Inspection',
        centre: 'Mumbai Central Hub',
        region: 'West',
        date: '2026-12-12',
        metric: '98% Pass',
        status: 'Verified',
      },
      {
        id: 'AUD-402',
        title: 'Financial Voucher Audit',
        centre: 'Pune East Kendra',
        region: 'West',
        date: '2026-12-07',
        metric: '95% Pass',
        status: 'Verified',
      },
      {
        id: 'AUD-403',
        title: 'Attendance Register Verification',
        centre: 'Chennai Adyar Centre',
        region: 'South',
        date: '2026-12-06',
        metric: '88% Pass',
        status: 'Pending',
      },
    ],
  },
};

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [
    LanguageSwitcherComponent,
    TranslatePipe,
    MatMenuModule,
    MatCardModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    SmoothFilterBarComponent,
  ],
  templateUrl: './reports.component.html',
  styleUrl: './reports.component.scss',
})
export class ReportsComponent {
  private readonly route = inject(ActivatedRoute);

  readonly displayedColumns = ['id', 'title', 'centre', 'region', 'date', 'metric', 'status'];
  readonly from = signal('');
  readonly to = signal('');
  readonly selected = signal<ReportRow | null>(null);
  readonly complianceValue = (metric: string) => Number.parseInt(metric, 10);

  readonly filters = signal<FilterState>({ search: '', status: 'ALL', region: 'ALL' });

  readonly reportType = toSignal(
    this.route.data.pipe(map((d) => (d['reportType'] as ReportType) ?? 'operational')),
    { initialValue: 'operational' as ReportType },
  );

  readonly preset = computed(() => REPORT_PRESETS[this.reportType()]);

  readonly filteredReports = computed(() => {
    const f = this.filters();
    return this.preset().rows.filter((r) => {
      const matchesSearch =
        !f.search ||
        r.title.toLowerCase().includes(f.search) ||
        r.centre.toLowerCase().includes(f.search) ||
        r.id.toLowerCase().includes(f.search);
      const matchesStatus = f.status === 'ALL' || r.status === f.status;
      const matchesRegion = f.region === 'ALL' || r.region === f.region;
      return (
        (!this.from() || r.date >= this.from()) &&
        (!this.to() || r.date <= this.to()) &&
        matchesSearch &&
        matchesStatus &&
        matchesRegion
      );
    });
  });

  exportCsv(): void {
    const rows = this.filteredReports();
    const { metricHeader, filePrefix } = this.preset();
    const header = ['Report ID', 'Title', 'Centre', 'Region', 'Date', metricHeader, 'Status'];
    const csvLines = [
      header.join(','),
      ...rows.map((r) =>
        [r.id, `"${r.title}"`, `"${r.centre}"`, r.region, r.date, `"${r.metric}"`, r.status].join(
          ',',
        ),
      ),
    ];
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filePrefix}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  exportPdf(): void {
    window.print();
  }
}
