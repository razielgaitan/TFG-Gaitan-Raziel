import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  OnInit,
  signal,
} from '@angular/core';
import { TooltipDirective } from '../../directives/tooltip.directive';
import { SeccionMatriz, TipoTareaMatriz } from '../../../features/quotes/models/quote.model';

@Component({
  selector: 'app-labor-matrix',
  standalone: true,
  imports: [TooltipDirective],
  templateUrl: './labor-matrix.component.html',
  styleUrl: './labor-matrix.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LaborMatrixComponent implements OnInit {
  sections = input.required<SeccionMatriz[]>();
  taskTypes = input.required<TipoTareaMatriz[]>();
  initialCells = input<Set<string>>(new Set<string>());
  readOnly = input<boolean>(false);

  protected open = signal(true);

  readonly markedCells = signal(new Set<string>());
  private closedLaborSections = signal(new Set<string>());
  readonly totalOperations = computed(() => this.markedCells().size);

  readonly sectionsWithParts = computed(() =>
    this.sections().filter(s => s.piezas.length > 0)
  );

  readonly sectionsVisible = computed(() => {
    const all = this.sectionsWithParts();
    if (!this.readOnly()) return all;
    return all.filter(s => this.sectionMarkedCount(s) > 0);
  });

  ngOnInit() {
    const cells = this.initialCells();
    if (cells.size > 0) this.markedCells.set(new Set(cells));
  }

  toggleOpen() { this.open.update(v => !v); }

  private cellKey(piezaId: string, tipoTareaId: string): string {
    return `${piezaId}||${tipoTareaId}`;
  }

  isCellMarked(piezaId: string, tipoTareaId: string): boolean {
    return this.markedCells().has(this.cellKey(piezaId, tipoTareaId));
  }

  toggleCell(piezaId: string, tipoTareaId: string) {
    const key = this.cellKey(piezaId, tipoTareaId);
    this.markedCells.update(cells => {
      const next = new Set(cells);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  }

  toggleLaborSection(id: string) {
    this.closedLaborSections.update(set => {
      const next = new Set(set);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  isLaborSectionOpen(id: string) { return !this.closedLaborSections().has(id); }

  piezaHasAnyMark(piezaId: string): boolean {
    return this.taskTypes().some(tt => this.markedCells().has(`${piezaId}||${tt.id}`));
  }

  isRowFullyMarked(piezaId: string): boolean {
    return this.taskTypes().length > 0 &&
      this.taskTypes().every(tt => this.isCellMarked(piezaId, tt.id));
  }

  toggleRow(piezaId: string) {
    const allMarked = this.isRowFullyMarked(piezaId);
    this.markedCells.update(cells => {
      const next = new Set(cells);
      this.taskTypes().forEach(tt => {
        const key = this.cellKey(piezaId, tt.id);
        allMarked ? next.delete(key) : next.add(key);
      });
      return next;
    });
  }

  sectionMarkedCount(section: SeccionMatriz): number {
    if (!this.markedCells().size) return 0;
    return [...this.markedCells()].filter(k =>
      section.piezas.some(p => k.startsWith(`${p.id}||`))
    ).length;
  }
}
