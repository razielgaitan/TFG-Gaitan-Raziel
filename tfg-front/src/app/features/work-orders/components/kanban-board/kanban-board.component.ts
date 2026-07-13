import { Component, ElementRef, OnDestroy, ViewChild, computed, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TooltipDirective } from '../../../../common/directives/tooltip.directive';
import {
  CdkDrag,
  CdkDragDrop,
  CdkDragMove,
  CdkDropList,
  moveItemInArray,
  transferArrayItem,
  DragDropModule
} from '@angular/cdk/drag-drop';
import { KanbanColumn, KanbanWorkOrder } from '../../models/work-order.model';

@Component({
  selector: 'app-kanban-board',
  standalone: true,
  imports: [CommonModule, DragDropModule, TooltipDirective],
  templateUrl: './kanban-board.component.html',
  styleUrls: ['./kanban-board.component.scss']
})
export class KanbanBoardComponent implements OnDestroy {
  @ViewChild('scrollContainer', { static: true }) scrollContainer!: ElementRef<HTMLElement>;

  columns = input.required<KanbanColumn[]>();
  validatingOrderId = input<string | null>(null);
  stageChange = output<{ orderId: string, targetStageId: string, sourceStageId: string | null }>();
  cardClick = output<KanbanWorkOrder>();
  finalizeClick = output<KanbanWorkOrder>();

  lastColumnId = computed(() => {
    const cols = this.columns();
    if (!cols.length) return null;
    return cols.reduce((max, col) => col.order > max.order ? col : max).id;
  });

  isDropAllowed = (drag: CdkDrag<KanbanWorkOrder>, drop: CdkDropList<KanbanWorkOrder[]>): boolean => {
    const item = drag.data;
    if (!item) return true;
    const targetCol = this.columns().find(col => col.workOrders === drop.data);
    if (!targetCol) return true;
    const sourceCol = this.columns().find(col => col.workOrders.some(o => o.id === item.id));
    if (!sourceCol) return true;
    return targetCol.order >= sourceCol.order;
  };

  canDragOrder(order: KanbanWorkOrder): boolean {
    if (!order.estado) return true;
    return order.estado === 'en_reparacion' || order.estado === 'recibido' || order.estado === 'bloqueado';
  }

  isWaitingParts(order: KanbanWorkOrder): boolean {
    return order.estado === 'bloqueado';
  }

  getDragTooltip(order: KanbanWorkOrder): string {
    const reasons: Record<string, string> = {

      en_revision: 'No se puede mover: orden en revisión',
      revision_final: 'No se puede mover: orden en revisión final',
      finalizado: 'No se puede mover: orden finalizada',
      cancelado: 'No se puede mover: orden cancelada',
    };
    return reasons[order.estado ?? ''] ?? 'No se puede mover en este estado';
  }

  private readonly PRIORITY_LABELS: Record<string, string> = {
    high: 'Alta',
    medium: 'Normal',
    low: 'Baja',
  };

  private readonly PRIORITY_CLASSES: Record<string, string> = {
    high: 'bg-amber-100 text-amber-700',
    medium: 'bg-gray-100 text-gray-600',
    low: 'bg-green-100 text-green-700',
  };

  getPriorityLabel(priority: string): string {
    return this.PRIORITY_LABELS[priority?.toLowerCase()] ?? priority;
  }

  getPriorityClasses(priority: string): string {
    return this.PRIORITY_CLASSES[priority?.toLowerCase()] ?? 'bg-gray-100 text-gray-500';
  }

  private scrollRaf: number | null = null;
  private readonly EDGE_ZONE = 120;
  private readonly SCROLL_SPEED = 12;

  drop(event: CdkDragDrop<KanbanWorkOrder[]>, targetStageId: string) {
    this.stopAutoScroll();
    if (event.previousContainer === event.container) {
      moveItemInArray(event.container.data, event.previousIndex, event.currentIndex);
    } else {
      const movedItem = event.previousContainer.data[event.previousIndex];
      const sourceStageId = this.columns().find(col => col.workOrders === event.previousContainer.data)?.id ?? null;
      transferArrayItem(
        event.previousContainer.data,
        event.container.data,
        event.previousIndex,
        event.currentIndex,
      );
      this.stageChange.emit({ orderId: movedItem.id, targetStageId, sourceStageId });
    }
  }

  onDragMoved(event: CdkDragMove) {
    const container = this.scrollContainer.nativeElement;
    const containerRect = container.getBoundingClientRect();
    const pointerX = event.pointerPosition.x;

    const distFromLeft = pointerX - containerRect.left;
    const distFromRight = containerRect.right - pointerX;

    this.stopAutoScroll();

    if (distFromLeft < this.EDGE_ZONE || distFromRight < this.EDGE_ZONE) {
      const scroll = () => {
        if (distFromLeft < this.EDGE_ZONE) {
          const speed = this.SCROLL_SPEED * (1 - distFromLeft / this.EDGE_ZONE);
          container.scrollLeft -= speed;
        } else {
          const speed = this.SCROLL_SPEED * (1 - distFromRight / this.EDGE_ZONE);
          container.scrollLeft += speed;
        }
        this.scrollRaf = requestAnimationFrame(scroll);
      };
      this.scrollRaf = requestAnimationFrame(scroll);
    }
  }

  onDragEnded() {
    this.stopAutoScroll();
  }

  private stopAutoScroll() {
    if (this.scrollRaf !== null) {
      cancelAnimationFrame(this.scrollRaf);
      this.scrollRaf = null;
    }
  }

  onCardClick(order: KanbanWorkOrder) {
    this.cardClick.emit(order);
  }

  onFinalizeClick(order: KanbanWorkOrder, event: MouseEvent) {
    event.stopPropagation();
    this.finalizeClick.emit(order);
  }

  ngOnDestroy() {
    this.stopAutoScroll();
  }
}
