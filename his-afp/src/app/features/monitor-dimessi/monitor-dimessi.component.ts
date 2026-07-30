import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MonitorDimessiService, PazienteDimesso } from './monitor-dimessi.service';

@Component({
  selector: 'app-monitor-dimessi',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './monitor-dimessi.component.html',
  styleUrls: ['./monitor-dimessi.component.scss']
})
export class MonitorDimessiComponent implements OnInit {
  protected readonly service = inject(MonitorDimessiService);

  readonly sortDirection = signal<'asc' | 'desc'>('desc');

  readonly dimessiOrdinati = computed(() => {
    const lista = [...this.service.dimessi()];
    const direction = this.sortDirection();

    return lista.sort((a, b) => {
      const dateStrA = a.data_ora_dimissione || a.dataOraDimissione || a.dataDimissione || '';
      const dateStrB = b.data_ora_dimissione || b.dataOraDimissione || b.dataDimissione || '';

      const timeA = dateStrA ? new Date(dateStrA).getTime() : 0;
      const timeB = dateStrB ? new Date(dateStrB).getTime() : 0;

      return direction === 'asc' ? timeA - timeB : timeB - timeA;
    });
  });

  ngOnInit(): void {
    this.service.loadDimessiUltime24h();
  }

  toggleSort(): void {
    this.sortDirection.set(this.sortDirection() === 'asc' ? 'desc' : 'asc');
  }
}