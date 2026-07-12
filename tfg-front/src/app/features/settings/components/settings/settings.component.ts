import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SnackbarService } from '../../../../core/services/snackbar.service';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { SettingsService } from '../../services/settings.service';
import { Stage, Location, InspectionPoint } from '../../models/settings.model';
import { WorkOrdersService } from '../../../work-orders/services/work-orders.service';
import { StageDialogComponent } from '../dialogs/stage-dialog/stage-dialog.component';
import { LocationDialogComponent } from '../dialogs/location-dialog/location-dialog.component';
import { InspectionPointDialogComponent } from '../dialogs/inspection-point-dialog/inspection-point-dialog.component';
import { ConfirmDeleteDialogComponent } from '../dialogs/confirm-delete-dialog/confirm-delete-dialog.component';
import { TooltipDirective } from '../../../../common/directives/tooltip.directive';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, MatDialogModule, TooltipDirective],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss',
})
export class SettingsComponent implements OnInit {
  private workOrdersService = inject(WorkOrdersService);
  private settingsService = inject(SettingsService);
  private notify = inject(SnackbarService);
  private dialog = inject(MatDialog);

  stages = signal<Stage[]>([]);
  isLoadingStages = signal(true);

  locations = signal<Location[]>([]);
  isLoadingLocations = signal(true);

  inspectionPoints = signal<InspectionPoint[]>([]);
  isLoadingInspectionPoints = signal(true);

  ngOnInit() {
    this.loadStages();
    this.loadLocations();
    this.loadInspectionPoints();
  }

  loadStages() {
    this.isLoadingStages.set(true);
    this.workOrdersService.getAllStages().subscribe({
      next: (stages) => {
        this.stages.set([...stages].sort((a, b) => a.orden - b.orden) as Stage[]);
        this.isLoadingStages.set(false);
      },
      error: () => {
        this.notify.error('Error al cargar las etapas');
        this.isLoadingStages.set(false);
      },
    });
  }

  moveStage(index: number, dir: 1 | -1) {
    const arr = [...this.stages()];
    const swap = index + dir;
    if (swap < 0 || swap >= arr.length) return;
    [arr[index], arr[swap]] = [arr[swap], arr[index]];
    this.stages.set(arr);
    this.settingsService.reorderStages({
      stages: arr.map((s, i) => ({ id: s.id, order: i + 1 })),
    }).subscribe({ error: () => this.loadStages() });
  }

  openCreateStage() {
    this.dialog.open(StageDialogComponent, {
      width: '560px',
      disableClose: true,
      data: { defaultOrder: this.stages().length },
      panelClass: 'bg-transparent',
    }).afterClosed().subscribe(result => { if (result) this.loadStages(); });
  }

  openEditStage(stage: Stage) {
    this.dialog.open(StageDialogComponent, {
      width: '560px',
      disableClose: true,
      data: { stage },
      panelClass: 'bg-transparent',
    }).afterClosed().subscribe(result => { if (result) this.loadStages(); });
  }

  confirmDeleteStage(stage: Stage) {
    if (this.stages().length <= 1) {
      this.notify.error('Debe existir al menos una etapa');
      return;
    }
    if (stage.es_predeterminada) {
      this.notify.error('No se puede eliminar la etapa predeterminada');
      return;
    }
    this.dialog.open(ConfirmDeleteDialogComponent, {
      width: '440px',
      panelClass: 'bg-transparent',
      data: {
        title: '¿Eliminar etapa?',
        entity: { label: 'la etapa', name: stage.nombre },
        message: 'Esta acción no se puede deshacer.',
      },
    }).afterClosed().subscribe(confirmed => {
      if (confirmed) this.deleteStage(stage);
    });
  }

  private deleteStage(stage: Stage) {
    this.settingsService.deleteStage(stage.id).subscribe({
      next: () => {
        this.notify.success('Etapa eliminada');
        this.loadStages();
      },
      error: (err) => this.notify.error(err.error?.message || 'Error al eliminar la etapa'),
    });
  }

  loadLocations() {
    this.isLoadingLocations.set(true);
    this.settingsService.getLocations().subscribe({
      next: (locations) => {
        this.locations.set(locations);
        this.isLoadingLocations.set(false);
      },
      error: () => {
        this.notify.error('Error al cargar las ubicaciones');
        this.isLoadingLocations.set(false);
      },
    });
  }

  openCreateLocation() {
    this.dialog.open(LocationDialogComponent, {
      width: '560px',
      disableClose: true,
      panelClass: 'bg-transparent',
    }).afterClosed().subscribe(result => { if (result) this.loadLocations(); });
  }

  openEditLocation(location: Location) {
    this.dialog.open(LocationDialogComponent, {
      width: '560px',
      disableClose: true,
      data: location,
      panelClass: 'bg-transparent',
    }).afterClosed().subscribe(result => { if (result) this.loadLocations(); });
  }

  confirmDeleteLocation(location: Location) {
    this.dialog.open(ConfirmDeleteDialogComponent, {
      width: '440px',
      panelClass: 'bg-transparent',
      data: {
        title: '¿Eliminar ubicación?',
        entity: { label: 'la ubicación', name: location.nombre },
        message: 'Esta acción no se puede deshacer.',
      },
    }).afterClosed().subscribe(confirmed => {
      if (confirmed) this.deleteLocation(location);
    });
  }

  private deleteLocation(location: Location) {
    this.settingsService.deleteLocation(location.id).subscribe({
      next: () => {
        this.notify.success('Ubicación eliminada');
        this.loadLocations();
      },
      error: (err) => this.notify.error(err.error?.message || 'Error al eliminar la ubicación'),
    });
  }

  loadInspectionPoints() {
    this.isLoadingInspectionPoints.set(true);
    this.settingsService.getInspectionPoints().subscribe({
      next: (points) => {
        this.inspectionPoints.set(points);
        this.isLoadingInspectionPoints.set(false);
      },
      error: () => {
        this.notify.error('Error al cargar los puntos de inspección');
        this.isLoadingInspectionPoints.set(false);
      },
    });
  }

  openCreateInspectionPoint() {
    this.dialog.open(InspectionPointDialogComponent, {
      width: '520px',
      disableClose: true,
      panelClass: 'bg-transparent',
    }).afterClosed().subscribe(result => { if (result) this.loadInspectionPoints(); });
  }

  openEditInspectionPoint(point: InspectionPoint) {
    this.dialog.open(InspectionPointDialogComponent, {
      width: '520px',
      disableClose: true,
      data: point,
      panelClass: 'bg-transparent',
    }).afterClosed().subscribe(result => { if (result) this.loadInspectionPoints(); });
  }

  confirmDeleteInspectionPoint(point: InspectionPoint) {
    this.dialog.open(ConfirmDeleteDialogComponent, {
      width: '440px',
      panelClass: 'bg-transparent',
      data: {
        title: '¿Eliminar punto de inspección?',
        message: 'Esta acción no se puede deshacer. Las inspecciones ya creadas conservan el texto del punto.',
      },
    }).afterClosed().subscribe(confirmed => {
      if (confirmed) this.deleteInspectionPoint(point);
    });
  }

  private deleteInspectionPoint(point: InspectionPoint) {
    this.settingsService.deleteInspectionPoint(point.id).subscribe({
      next: () => {
        this.notify.success('Punto eliminado');
        this.loadInspectionPoints();
      },
      error: (err) => this.notify.error(err.error?.message || 'Error al eliminar el punto'),
    });
  }
}
